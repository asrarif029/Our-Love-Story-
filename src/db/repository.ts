import { asc, count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  futureItems,
  loveLetters,
  memories,
  memoryCategories,
  privateMediaFiles,
  siteSettings,
  songs,
  timelineEvents,
  users,
} from './schema.ts';

export const OWNER_ADMIN_EMAIL = 'asrarifking@gmail.com';

const TRANSIENT_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ENETUNREACH',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08003',
  '08006',
]);

function isTransientConnectionError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === 'object') {
      const errObj = current as { code?: unknown; message?: unknown; cause?: unknown };
      const code = typeof errObj.code === 'string' ? errObj.code.toUpperCase() : '';
      if (TRANSIENT_CODES.has(code)) return true;

      const msg = typeof errObj.message === 'string' ? errObj.message.toLowerCase() : '';
      if (
        msg.includes('connection terminated') ||
        msg.includes('connection ended unexpectedly') ||
        msg.includes('connection reset') ||
        msg.includes('econnreset') ||
        msg.includes('econnrefused') ||
        msg.includes('etimedout') ||
        msg.includes('socket hang up') ||
        msg.includes('terminating connection due to administrator command') ||
        msg.includes('the database system is starting up')
      ) {
        return true;
      }
      current = errObj.cause;
    } else {
      break;
    }
  }
  return false;
}

function wrapDbError(context: string, error: unknown): Error {
  console.error(`${context}:`, error);
  return new Error('Database operation failed. Please try again.', { cause: error });
}

async function withDbRetry<T>(context: string, operation: () => Promise<T>): Promise<T> {
  const delays = [300, 800, 1600];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < delays.length && isTransientConnectionError(error)) {
        const delayMs = delays[attempt];
        console.warn(`${context} transient connection error (attempt ${attempt + 1}), retrying in ${delayMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw wrapDbError(context, error);
    }
  }

  throw wrapDbError(context, lastError);
}

export async function syncFirebaseUser(uid: string, email: string, displayName: string) {
  return withDbRetry('syncFirebaseUser failed', async () => {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({ email, displayName })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const adminCountRes = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAnyAdmin = Number(adminCountRes[0]?.value ?? 0) > 0;
    const isOwner = email.toLowerCase() === OWNER_ADMIN_EMAIL;
    const assignedRole = isOwner || !hasAnyAdmin ? 'admin' : 'visitor';

    const inserted = await db
      .insert(users)
      .values({ uid, email, displayName, role: assignedRole })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning();

    return inserted[0];
  });
}

export async function ensureInitialSettingsSeeded(): Promise<void> {
  return withDbRetry('ensureInitialSettingsSeeded failed', async () => {
    const existingSettings = await db.select().from(siteSettings).limit(1);
    if (existingSettings.length > 0) {
      return;
    }

    await db.insert(siteSettings).values({
      siteTitle: 'Our Love Story',
      siteTitleBn: 'আমাদের ভালোবাসার গল্প',
      tagline: 'Every Moment With You Is Special',
      taglineBn: 'তোমার সাথে প্রতিটি মুহূর্তই বিশেষ',
      partnerOneName: '',
      partnerOneNameBn: '',
      partnerTwoName: '',
      partnerTwoNameBn: '',
      relationshipStartDate: '',
      anniversaryDate: '',
      heroImageUrl: '',
      heroSubtitle: '',
      heroSubtitleBn: '',
      welcomeTitle: 'Welcome to Our Private Sanctuary',
      welcomeTitleBn: 'আমাদের নিভৃত ভুবনে স্বাগতম',
      welcomeMessage:
        'Enter your private invitation passcode or sign in with Google to open Our Love Story.',
      welcomeMessageBn:
        'আমাদের একান্ত ভালোবাসার ভুবনে প্রবেশ করতে তোমার ব্যক্তিগত পাসকোড দাও অথবা গুগল দিয়ে সাইন ইন করো।',
      surpriseTitle: '',
      surpriseTitleBn: '',
      surpriseMessage: '',
      surpriseMessageBn: '',
      surprisePhotoUrl: '',
      surpriseWishes: '',
      surpriseWishesBn: '',
      finalTitle: '',
      finalTitleBn: '',
      finalMessage: '',
      finalMessageBn: '',
      finalWishes: '',
      finalWishesBn: '',
      visitorPasscodeHash: '',
      adminPasswordHash: '',
      isDemoContent: false,
    });
  });
}

export async function getRawSettings() {
  return withDbRetry('getRawSettings failed', async () => {
    await ensureInitialSettingsSeeded();
    const rows = await db.select().from(siteSettings).limit(1);
    return rows[0];
  });
}

function sanitizeSettingsRow(s: typeof siteSettings.$inferSelect) {
  const { visitorPasscodeHash, adminPasswordHash, ...safeSettings } = s;
  const hasEnvPasscode = Boolean(process.env['VISITOR_PASSCODE']?.trim());
  const hasEnvAdminPassword = Boolean(process.env['ADMIN_PASSWORD']?.trim());

  return {
    ...safeSettings,
    hasVisitorPasscode: Boolean(visitorPasscodeHash) || hasEnvPasscode,
    hasAdminPassword: Boolean(adminPasswordHash) || hasEnvAdminPassword,
    hasEnvAdminPassword,
  };
}

export async function getEntranceInfo() {
  return withDbRetry('getEntranceInfo failed', async () => {
    const s = await getRawSettings();
    const adminRes = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAdminAccount = Number(adminRes[0]?.value ?? 0) > 0;
    const hasEnvPasscode = Boolean(process.env['VISITOR_PASSCODE']?.trim());
    const hasEnvAdminPassword = Boolean(process.env['ADMIN_PASSWORD']?.trim());

    return {
      siteTitle: s.siteTitle,
      siteTitleBn: s.siteTitleBn,
      tagline: s.tagline,
      taglineBn: s.taglineBn,
      welcomeTitle: s.welcomeTitle,
      welcomeTitleBn: s.welcomeTitleBn,
      welcomeMessage: s.welcomeMessage,
      welcomeMessageBn: s.welcomeMessageBn,
      hasVisitorPasscode: Boolean(s.visitorPasscodeHash) || hasEnvPasscode,
      hasAdminPassword: Boolean(s.adminPasswordHash) || hasEnvAdminPassword,
      hasEnvAdminPassword,
      hasAdminAccount,
    };
  });
}

export async function getFullStoryPayload() {
  return withDbRetry('getFullStoryPayload failed', async () => {
    const s = await getRawSettings();
    const [categories, memoryList, timeline, letters, songList, future] = await Promise.all([
      db.select().from(memoryCategories).orderBy(asc(memoryCategories.sortOrder), asc(memoryCategories.id)),
      db.select().from(memories).orderBy(asc(memories.id)),
      db.select().from(timelineEvents).orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id)),
      db.select().from(loveLetters).orderBy(asc(loveLetters.sortOrder), asc(loveLetters.id)),
      db.select().from(songs).orderBy(asc(songs.sortOrder), asc(songs.id)),
      db.select().from(futureItems).orderBy(asc(futureItems.sortOrder), asc(futureItems.id)),
    ]);

    return {
      settings: sanitizeSettingsRow(s),
      categories,
      memories: memoryList,
      timeline,
      letters,
      songs: songList,
      futureItems: future,
    };
  });
}

export async function updateSiteSettings(payload: Partial<typeof siteSettings.$inferInsert>) {
  return withDbRetry('updateSiteSettings failed', async () => {
    await ensureInitialSettingsSeeded();
    const current = await getRawSettings();
    if (!current) {
      const inserted = await db
        .insert(siteSettings)
        .values({
          ...payload,
          updatedAt: new Date(),
        })
        .returning();
      return sanitizeSettingsRow(inserted[0]);
    }
    const updated = await db
      .update(siteSettings)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.id, current.id))
      .returning();
    return sanitizeSettingsRow(updated[0]);
  });
}

export async function createCategory(name: string, nameBn = '') {
  return withDbRetry('createCategory failed', async () => {
    const existing = await db.select().from(memoryCategories).where(eq(memoryCategories.name, name)).limit(1);
    if (existing.length > 0) {
      if (nameBn && !existing[0].nameBn) {
        const updated = await db
          .update(memoryCategories)
          .set({ nameBn })
          .where(eq(memoryCategories.id, existing[0].id))
          .returning();
        return updated[0];
      }
      return existing[0];
    }
    const rows = await db.insert(memoryCategories).values({ name, nameBn, sortOrder: 10 }).returning();
    return rows[0];
  });
}

export async function deleteCategory(id: number) {
  return withDbRetry('deleteCategory failed', async () => {
    await db.delete(memoryCategories).where(eq(memoryCategories.id, id));
  });
}

export async function createMemory(data: {
  mediaType: string;
  title: string;
  titleBn?: string;
  caption: string;
  captionBn?: string;
  memoryDate: string;
  category: string;
  categoryBn?: string;
  mediaUrl: string;
  storageFilename?: string;
}) {
  return withDbRetry('createMemory failed', async () => {
    const rows = await db.insert(memories).values(data).returning();
    return rows[0];
  });
}

export async function updateMemory(
  id: number,
  data: Partial<{
    mediaType: string;
    title: string;
    titleBn: string;
    caption: string;
    captionBn: string;
    memoryDate: string;
    category: string;
    categoryBn: string;
    mediaUrl: string;
  }>,
) {
  return withDbRetry('updateMemory failed', async () => {
    const rows = await db.update(memories).set(data).where(eq(memories.id, id)).returning();
    return rows[0];
  });
}

export async function deleteMemory(id: number) {
  return withDbRetry('deleteMemory failed', async () => {
    const rows = await db.delete(memories).where(eq(memories.id, id)).returning();
    return rows[0];
  });
}

export async function createTimelineEvent(data: {
  milestoneType: string;
  milestoneTypeBn?: string;
  title: string;
  titleBn?: string;
  eventDate: string;
  description: string;
  descriptionBn?: string;
  location: string;
  locationBn?: string;
  sortOrder: number;
}) {
  return withDbRetry('createTimelineEvent failed', async () => {
    const rows = await db.insert(timelineEvents).values(data).returning();
    return rows[0];
  });
}

export async function updateTimelineEvent(
  id: number,
  data: Partial<{
    milestoneType: string;
    milestoneTypeBn: string;
    title: string;
    titleBn: string;
    eventDate: string;
    description: string;
    descriptionBn: string;
    location: string;
    locationBn: string;
    sortOrder: number;
  }>,
) {
  return withDbRetry('updateTimelineEvent failed', async () => {
    const rows = await db.update(timelineEvents).set(data).where(eq(timelineEvents.id, id)).returning();
    return rows[0];
  });
}

export async function deleteTimelineEvent(id: number) {
  return withDbRetry('deleteTimelineEvent failed', async () => {
    await db.delete(timelineEvents).where(eq(timelineEvents.id, id));
  });
}

export async function createLoveLetter(data: {
  promptLabel: string;
  promptLabelBn?: string;
  title: string;
  titleBn?: string;
  salutation: string;
  salutationBn?: string;
  body: string;
  bodyBn?: string;
  signature: string;
  signatureBn?: string;
  sortOrder: number;
}) {
  return withDbRetry('createLoveLetter failed', async () => {
    const rows = await db.insert(loveLetters).values(data).returning();
    return rows[0];
  });
}

export async function updateLoveLetter(
  id: number,
  data: Partial<{
    promptLabel: string;
    promptLabelBn: string;
    title: string;
    titleBn: string;
    salutation: string;
    salutationBn: string;
    body: string;
    bodyBn: string;
    signature: string;
    signatureBn: string;
    sortOrder: number;
  }>,
) {
  return withDbRetry('updateLoveLetter failed', async () => {
    const rows = await db.update(loveLetters).set(data).where(eq(loveLetters.id, id)).returning();
    return rows[0];
  });
}

export async function deleteLoveLetter(id: number) {
  return withDbRetry('deleteLoveLetter failed', async () => {
    await db.delete(loveLetters).where(eq(loveLetters.id, id));
  });
}

export async function createSong(data: {
  title: string;
  titleBn?: string;
  artist: string;
  artistBn?: string;
  coverUrl: string;
  audioUrl: string;
  storageFilename?: string;
  durationSeconds: number;
  sortOrder: number;
}) {
  return withDbRetry('createSong failed', async () => {
    const rows = await db.insert(songs).values(data).returning();
    return rows[0];
  });
}

export async function updateSong(
  id: number,
  data: Partial<{
    title: string;
    titleBn: string;
    artist: string;
    artistBn: string;
    coverUrl: string;
    audioUrl: string;
    durationSeconds: number;
    sortOrder: number;
  }>,
) {
  return withDbRetry('updateSong failed', async () => {
    const rows = await db.update(songs).set(data).where(eq(songs.id, id)).returning();
    return rows[0];
  });
}

export async function deleteSong(id: number) {
  return withDbRetry('deleteSong failed', async () => {
    await db.delete(songs).where(eq(songs.id, id));
  });
}

export async function createFutureItem(data: {
  sectionType: string;
  title: string;
  titleBn?: string;
  description: string;
  descriptionBn?: string;
  targetDate: string;
  targetDateBn?: string;
  isFulfilled: boolean;
  sortOrder: number;
}) {
  return withDbRetry('createFutureItem failed', async () => {
    const rows = await db.insert(futureItems).values(data).returning();
    return rows[0];
  });
}

export async function updateFutureItem(
  id: number,
  data: Partial<{
    sectionType: string;
    title: string;
    titleBn: string;
    description: string;
    descriptionBn: string;
    targetDate: string;
    targetDateBn: string;
    isFulfilled: boolean;
    sortOrder: number;
  }>,
) {
  return withDbRetry('updateFutureItem failed', async () => {
    const rows = await db.update(futureItems).set(data).where(eq(futureItems.id, id)).returning();
    return rows[0];
  });
}

export async function deleteFutureItem(id: number) {
  return withDbRetry('deleteFutureItem failed', async () => {
    await db.delete(futureItems).where(eq(futureItems.id, id));
  });
}

export async function listUsers() {
  return withDbRetry('listUsers failed', async () => {
    return await db.select().from(users).orderBy(asc(users.createdAt));
  });
}

export async function updateUserRole(id: number, role: 'admin' | 'visitor') {
  try {
    return await withDbRetry('updateUserRole failed', async () => {
      if (role === 'visitor') {
        const admins = await db.select().from(users).where(eq(users.role, 'admin'));
        if (admins.length <= 1 && admins[0]?.id === id) {
          throw new Error('Cannot remove the last remaining admin.');
        }
      }
      const rows = await db.update(users).set({ role }).where(eq(users.id, id)).returning();
      return rows[0];
    });
  } catch (error) {
    if (error instanceof Error && error.cause instanceof Error && error.cause.message.includes('last remaining admin')) {
      throw error.cause;
    }
    throw error;
  }
}

export async function recordPrivateMediaFile(data: {
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUid: string;
}) {
  return withDbRetry('recordPrivateMediaFile failed', async () => {
    const rows = await db.insert(privateMediaFiles).values(data).returning();
    return rows[0];
  });
}

export async function getPrivateMediaMetadata(filename: string) {
  return withDbRetry('getPrivateMediaMetadata failed', async () => {
    const rows = await db
      .select()
      .from(privateMediaFiles)
      .where(eq(privateMediaFiles.filename, filename))
      .limit(1);
    return rows[0] ?? null;
  });
}
