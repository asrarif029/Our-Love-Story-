import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase.ts';
import { DEFAULT_MEMORY_CATEGORIES } from './default-categories.ts';
import type {
  AuthUser,
  EntranceInfo,
  FutureItem,
  Language,
  LoveLetterItem,
  MemberRecord,
  MemoryCategory,
  MemoryItem,
  SiteSettings,
  SongItem,
  StoryPayload,
  TimelineEventItem,
} from '../types/story.ts';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function createRandomSalt(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(digest));
  }
  // Minimal deterministic fallback if subtle crypto is unavailable in non-HTTPS context
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < data.length; i += 1) {
    h1 ^= data[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= data[i] + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashBrowserPasscode(passcode: string): Promise<string> {
  const salt = createRandomSalt(16);
  const hash = await sha256Hex(`${salt}:${passcode}`);
  return `sha256:${salt}:${hash}`;
}

export async function verifyBrowserPasscode(
  passcode: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash) return false;
  if (storedHash.startsWith('sha256:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) return false;
    const actualHex = await sha256Hex(`${salt}:${passcode}`);
    return actualHex === expectedHex;
  }
  return passcode === storedHash;
}

function createClientSessionToken(prefix: 'v1' | 'a1'): string {
  return `${prefix}.${createRandomSalt(16)}.${Date.now().toString(36)}`;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFriendlyFirestoreError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let inner = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      inner = parsed.error;
    }
  } catch {
    // plain message
  }

  const lower = inner.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Firestore permission denied on our-love-story-251e0. Please ensure Firestore Database is enabled and security rules allow read/write access.';
  }
  if (lower.includes('client is offline') || lower.includes('network')) {
    return 'Unable to reach Firebase Firestore right now. Please check your internet connection.';
  }
  return inner || fallback;
}

async function testConnection() {
  try {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }
    await auth.authStateReady();
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore connection check reported offline status; verify Firestore is enabled and reachable.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export const EMPTY_SETTINGS: SiteSettings = {
  id: 'settings',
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
  isDemoContent: false,
  hasVisitorPasscode: false,
  hasAdminPassword: false,
  hasEnvAdminPassword: false,
  updatedAt: '',
};

const SETTINGS_COLLECTION = 'story';
const SETTINGS_DOC_ID = 'settings';

function mergeSettings(raw?: Record<string, unknown>): SiteSettings {
  if (!raw) return { ...EMPTY_SETTINGS };
  return {
    ...EMPTY_SETTINGS,
    id: SETTINGS_DOC_ID,
    siteTitle: typeof raw.siteTitle === 'string' ? raw.siteTitle : EMPTY_SETTINGS.siteTitle,
    siteTitleBn: typeof raw.siteTitleBn === 'string' ? raw.siteTitleBn : EMPTY_SETTINGS.siteTitleBn,
    tagline: typeof raw.tagline === 'string' ? raw.tagline : EMPTY_SETTINGS.tagline,
    taglineBn: typeof raw.taglineBn === 'string' ? raw.taglineBn : EMPTY_SETTINGS.taglineBn,
    partnerOneName: typeof raw.partnerOneName === 'string' ? raw.partnerOneName : '',
    partnerOneNameBn: typeof raw.partnerOneNameBn === 'string' ? raw.partnerOneNameBn : '',
    partnerTwoName: typeof raw.partnerTwoName === 'string' ? raw.partnerTwoName : '',
    partnerTwoNameBn: typeof raw.partnerTwoNameBn === 'string' ? raw.partnerTwoNameBn : '',
    relationshipStartDate:
      typeof raw.relationshipStartDate === 'string' ? raw.relationshipStartDate : '',
    anniversaryDate: typeof raw.anniversaryDate === 'string' ? raw.anniversaryDate : '',
    heroImageUrl: typeof raw.heroImageUrl === 'string' ? raw.heroImageUrl : '',
    heroSubtitle: typeof raw.heroSubtitle === 'string' ? raw.heroSubtitle : '',
    heroSubtitleBn: typeof raw.heroSubtitleBn === 'string' ? raw.heroSubtitleBn : '',
    welcomeTitle:
      typeof raw.welcomeTitle === 'string' ? raw.welcomeTitle : EMPTY_SETTINGS.welcomeTitle,
    welcomeTitleBn:
      typeof raw.welcomeTitleBn === 'string' ? raw.welcomeTitleBn : EMPTY_SETTINGS.welcomeTitleBn,
    welcomeMessage:
      typeof raw.welcomeMessage === 'string' ? raw.welcomeMessage : EMPTY_SETTINGS.welcomeMessage,
    welcomeMessageBn:
      typeof raw.welcomeMessageBn === 'string'
        ? raw.welcomeMessageBn
        : EMPTY_SETTINGS.welcomeMessageBn,
    surpriseTitle: typeof raw.surpriseTitle === 'string' ? raw.surpriseTitle : '',
    surpriseTitleBn: typeof raw.surpriseTitleBn === 'string' ? raw.surpriseTitleBn : '',
    surpriseMessage: typeof raw.surpriseMessage === 'string' ? raw.surpriseMessage : '',
    surpriseMessageBn: typeof raw.surpriseMessageBn === 'string' ? raw.surpriseMessageBn : '',
    surprisePhotoUrl: typeof raw.surprisePhotoUrl === 'string' ? raw.surprisePhotoUrl : '',
    surpriseWishes: typeof raw.surpriseWishes === 'string' ? raw.surpriseWishes : '',
    surpriseWishesBn: typeof raw.surpriseWishesBn === 'string' ? raw.surpriseWishesBn : '',
    finalTitle: typeof raw.finalTitle === 'string' ? raw.finalTitle : '',
    finalTitleBn: typeof raw.finalTitleBn === 'string' ? raw.finalTitleBn : '',
    finalMessage: typeof raw.finalMessage === 'string' ? raw.finalMessage : '',
    finalMessageBn: typeof raw.finalMessageBn === 'string' ? raw.finalMessageBn : '',
    finalWishes: typeof raw.finalWishes === 'string' ? raw.finalWishes : '',
    finalWishesBn: typeof raw.finalWishesBn === 'string' ? raw.finalWishesBn : '',
    isDemoContent: false,
    hasVisitorPasscode: Boolean(
      raw.hasVisitorPasscode || raw.visitorPasscodeHash || raw.visitorPasscode,
    ),
    hasAdminPassword: Boolean(raw.hasAdminPassword || raw.adminPasswordHash),
    hasEnvAdminPassword: false,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export async function fetchFirestoreEntranceInfo(): Promise<EntranceInfo | null> {
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID));
    if (!snap.exists()) {
      return {
        siteTitle: EMPTY_SETTINGS.siteTitle,
        siteTitleBn: EMPTY_SETTINGS.siteTitleBn,
        tagline: EMPTY_SETTINGS.tagline,
        taglineBn: EMPTY_SETTINGS.taglineBn,
        welcomeTitle: EMPTY_SETTINGS.welcomeTitle,
        welcomeTitleBn: EMPTY_SETTINGS.welcomeTitleBn,
        welcomeMessage: EMPTY_SETTINGS.welcomeMessage,
        welcomeMessageBn: EMPTY_SETTINGS.welcomeMessageBn,
        hasVisitorPasscode: false,
        hasAdminPassword: false,
        hasEnvAdminPassword: false,
        hasAdminAccount: false,
      };
    }
    const s = mergeSettings(snap.data() as Record<string, unknown>);
    return {
      siteTitle: s.siteTitle,
      siteTitleBn: s.siteTitleBn,
      tagline: s.tagline,
      taglineBn: s.taglineBn,
      welcomeTitle: s.welcomeTitle,
      welcomeTitleBn: s.welcomeTitleBn,
      welcomeMessage: s.welcomeMessage,
      welcomeMessageBn: s.welcomeMessageBn,
      hasVisitorPasscode: s.hasVisitorPasscode,
      hasAdminPassword: s.hasAdminPassword,
      hasEnvAdminPassword: s.hasEnvAdminPassword,
      hasAdminAccount: Boolean(s.hasVisitorPasscode || s.hasAdminPassword),
    };
  } catch {
    return null;
  }
}

export async function verifyOrSetupFirestoreVisitorPasscode(
  passcode: string,
  lang: Language,
): Promise<{ ok: true; token: string; user: AuthUser } | { ok: false; error: string }> {
  const trimmed = passcode.trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        lang === 'bn'
          ? 'অনুগ্রহ করে তোমার ব্যক্তিগত পাসকোড লেখো।'
          : 'Please enter your private passcode.',
    };
  }

  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  try {
    const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const snap = await getDoc(ref);
    const raw = snap.exists() ? (snap.data() as Record<string, unknown>) : {};

    const storedHash =
      typeof raw.visitorPasscodeHash === 'string' && raw.visitorPasscodeHash.trim()
        ? raw.visitorPasscodeHash.trim()
        : typeof raw.visitorPasscode === 'string' && raw.visitorPasscode.trim()
          ? raw.visitorPasscode.trim()
          : '';

    if (storedHash) {
      const matched = await verifyBrowserPasscode(trimmed, storedHash);
      if (!matched) {
        return {
          ok: false,
          error:
            lang === 'bn'
              ? 'ভুল পাসকোড দেওয়া হয়েছে। আবার চেষ্টা করো।'
              : 'Incorrect private passcode. Please try again.',
        };
      }
      return {
        ok: true,
        token: createClientSessionToken('v1'),
        user: {
          uid: 'private-guest',
          email: 'Private Guest',
          displayName: 'My Love',
          role: 'visitor',
          authType: 'passcode',
        },
      };
    }

    if (trimmed.length < 4) {
      return {
        ok: false,
        error:
          lang === 'bn'
            ? 'পাসকোড কমপক্ষে ৪ অক্ষরের হতে হবে।'
            : 'Passcode must be at least 4 characters.',
      };
    }

    const visitorPasscodeHash = await hashBrowserPasscode(trimmed);
    await setDoc(
      ref,
      {
        visitorPasscodeHash,
        hasVisitorPasscode: true,
        isDemoContent: false,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );

    return {
      ok: true,
      token: createClientSessionToken('v1'),
      user: {
        uid: 'private-guest',
        email: 'Private Guest',
        displayName: 'My Love',
        role: 'visitor',
        authType: 'passcode',
      },
    };
  } catch (err) {
    void path;
    return {
      ok: false,
      error: formatFriendlyFirestoreError(
        err,
        lang === 'bn'
          ? 'পাসকোড যাচাই করা যায়নি। আবার চেষ্টা করো।'
          : 'Unable to verify passcode right now.',
      ),
    };
  }
}

export async function verifyOrSetupFirestoreAdminPassword(
  password: string,
  lang: Language,
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const trimmed = password.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: lang === 'bn' ? 'অ্যাডমিন পাসওয়ার্ড লেখো।' : 'Please enter the admin password.',
    };
  }

  try {
    const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const snap = await getDoc(ref);
    const raw = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
    const storedHash =
      typeof raw.adminPasswordHash === 'string' && raw.adminPasswordHash.trim()
        ? raw.adminPasswordHash.trim()
        : '';

    if (storedHash) {
      const matched = await verifyBrowserPasscode(trimmed, storedHash);
      if (!matched) {
        return {
          ok: false,
          error:
            lang === 'bn'
              ? 'ভুল অ্যাডমিন পাসওয়ার্ড দেওয়া হয়েছে।'
              : 'Incorrect admin password.',
        };
      }
      return { ok: true, token: createClientSessionToken('a1') };
    }

    if (trimmed.length < 6) {
      return {
        ok: false,
        error:
          lang === 'bn'
            ? 'অ্যাডমিন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
            : 'Admin password must be at least 6 characters.',
      };
    }

    const adminPasswordHash = await hashBrowserPasscode(trimmed);
    await setDoc(
      ref,
      {
        adminPasswordHash,
        hasAdminPassword: true,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return { ok: true, token: createClientSessionToken('a1') };
  } catch (err) {
    return {
      ok: false,
      error: formatFriendlyFirestoreError(
        err,
        lang === 'bn'
          ? 'অ্যাডমিন পাসওয়ার্ড যাচাই করা যায়নি।'
          : 'Unable to verify admin password right now.',
      ),
    };
  }
}

async function listCollection<T>(colName: string): Promise<Array<T & { id: string }>> {
  try {
    const q = query(collection(db, colName), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as T),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

async function ensureDefaultFirestoreCategories(): Promise<MemoryCategory[]> {
  try {
    await Promise.all(
      DEFAULT_MEMORY_CATEGORIES.map((cat) =>
        setDoc(
          doc(db, 'categories', String(cat.id)),
          {
            name: cat.name,
            nameBn: cat.nameBn,
            sortOrder: cat.sortOrder,
          },
          { merge: true },
        ),
      ),
    );
  } catch {
    // Still return defaults even if current session lacks write permission
  }
  return DEFAULT_MEMORY_CATEGORIES.map((cat) => ({ ...cat }));
}

export async function fetchFirestoreStoryPayload(): Promise<StoryPayload> {
  const settingsPath = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  let settings = { ...EMPTY_SETTINGS };
  try {
    const settingsSnap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID));
    if (settingsSnap.exists()) {
      settings = mergeSettings(settingsSnap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  const [fetchedCategories, memories, timeline, letters, songs, futureItems] = await Promise.all([
    listCollection<Omit<MemoryCategory, 'id'>>('categories'),
    listCollection<Omit<MemoryItem, 'id'>>('memories'),
    listCollection<Omit<TimelineEventItem, 'id'>>('timeline'),
    listCollection<Omit<LoveLetterItem, 'id'>>('letters'),
    listCollection<Omit<SongItem, 'id'>>('songs'),
    listCollection<Omit<FutureItem, 'id'>>('futureItems'),
  ]);

  const categories: MemoryCategory[] =
    fetchedCategories.length > 0
      ? fetchedCategories
      : await ensureDefaultFirestoreCategories();

  categories.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  memories.sort((a, b) => (b.memoryDate || b.createdAt || '').localeCompare(a.memoryDate || a.createdAt || ''));
  timeline.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.eventDate || '').localeCompare(b.eventDate || ''));
  letters.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  songs.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  futureItems.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return {
    settings,
    categories,
    memories,
    timeline,
    letters,
    songs,
    futureItems,
  };
}

export async function saveFirestoreSettings(
  updates: Partial<SiteSettings> & { newVisitorPasscode?: string; newAdminPassword?: string },
): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  const cleanPayload: Record<string, unknown> = {};
  const allowedKeys: Array<keyof SiteSettings> = [
    'siteTitle',
    'siteTitleBn',
    'tagline',
    'taglineBn',
    'partnerOneName',
    'partnerOneNameBn',
    'partnerTwoName',
    'partnerTwoNameBn',
    'relationshipStartDate',
    'anniversaryDate',
    'heroImageUrl',
    'heroSubtitle',
    'heroSubtitleBn',
    'welcomeTitle',
    'welcomeTitleBn',
    'welcomeMessage',
    'welcomeMessageBn',
    'surpriseTitle',
    'surpriseTitleBn',
    'surpriseMessage',
    'surpriseMessageBn',
    'surprisePhotoUrl',
    'surpriseWishes',
    'surpriseWishesBn',
    'finalTitle',
    'finalTitleBn',
    'finalMessage',
    'finalMessageBn',
    'finalWishes',
    'finalWishesBn',
  ];

  for (const key of allowedKeys) {
    if (updates[key] !== undefined) {
      cleanPayload[key] = updates[key];
    }
  }

  const nextVisitorPasscode = updates.newVisitorPasscode?.trim();
  if (nextVisitorPasscode) {
    if (nextVisitorPasscode.length < 4) {
      throw new Error('Visitor passcode must be at least 4 characters.');
    }
    cleanPayload.visitorPasscodeHash = await hashBrowserPasscode(nextVisitorPasscode);
    cleanPayload.hasVisitorPasscode = true;
  }

  const nextAdminPassword = updates.newAdminPassword?.trim();
  if (nextAdminPassword) {
    if (nextAdminPassword.length < 6) {
      throw new Error('Admin password must be at least 6 characters.');
    }
    cleanPayload.adminPasswordHash = await hashBrowserPasscode(nextAdminPassword);
    cleanPayload.hasAdminPassword = true;
  }

  cleanPayload.isDemoContent = false;
  cleanPayload.updatedAt = new Date().toISOString();

  try {
    await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createFirestoreCategory(input: {
  name: string;
  nameBn: string;
  sortOrder?: number;
}): Promise<MemoryCategory> {
  const colName = 'categories';
  const payload = {
    name: input.name.trim(),
    nameBn: input.nameBn.trim(),
    sortOrder: input.sortOrder ?? Date.now(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function deleteFirestoreCategory(id: string | number): Promise<void> {
  const colName = 'categories';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function createFirestoreMemory(input: Omit<MemoryItem, 'id' | 'createdAt'>): Promise<MemoryItem> {
  const colName = 'memories';
  const payload = {
    mediaType: input.mediaType,
    title: input.title.trim(),
    titleBn: input.titleBn.trim(),
    caption: input.caption.trim(),
    captionBn: input.captionBn.trim(),
    memoryDate: input.memoryDate,
    category: input.category.trim(),
    categoryBn: input.categoryBn.trim(),
    mediaUrl: input.mediaUrl.trim(),
    storageFilename: input.storageFilename.trim(),
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateFirestoreMemory(item: MemoryItem): Promise<void> {
  const colName = 'memories';
  const docId = String(item.id);
  try {
    await updateDoc(doc(db, colName, docId), {
      mediaType: item.mediaType,
      title: item.title.trim(),
      titleBn: item.titleBn.trim(),
      caption: item.caption.trim(),
      captionBn: item.captionBn.trim(),
      memoryDate: item.memoryDate,
      category: item.category.trim(),
      categoryBn: item.categoryBn.trim(),
      mediaUrl: item.mediaUrl.trim(),
      storageFilename: item.storageFilename.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function deleteFirestoreMemory(id: string | number): Promise<void> {
  const colName = 'memories';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function createFirestoreTimeline(
  input: Omit<TimelineEventItem, 'id' | 'createdAt'>,
): Promise<TimelineEventItem> {
  const colName = 'timeline';
  const payload = {
    milestoneType: input.milestoneType.trim(),
    milestoneTypeBn: input.milestoneTypeBn.trim(),
    title: input.title.trim(),
    titleBn: input.titleBn.trim(),
    eventDate: input.eventDate,
    description: input.description.trim(),
    descriptionBn: input.descriptionBn.trim(),
    location: input.location.trim(),
    locationBn: input.locationBn.trim(),
    sortOrder: input.sortOrder ?? 0,
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateFirestoreTimeline(item: TimelineEventItem): Promise<void> {
  const colName = 'timeline';
  const docId = String(item.id);
  try {
    await updateDoc(doc(db, colName, docId), {
      milestoneType: item.milestoneType.trim(),
      milestoneTypeBn: item.milestoneTypeBn.trim(),
      title: item.title.trim(),
      titleBn: item.titleBn.trim(),
      eventDate: item.eventDate,
      description: item.description.trim(),
      descriptionBn: item.descriptionBn.trim(),
      location: item.location.trim(),
      locationBn: item.locationBn.trim(),
      sortOrder: item.sortOrder ?? 0,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function deleteFirestoreTimeline(id: string | number): Promise<void> {
  const colName = 'timeline';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function createFirestoreLetter(
  input: Omit<LoveLetterItem, 'id' | 'createdAt'>,
): Promise<LoveLetterItem> {
  const colName = 'letters';
  const payload = {
    promptLabel: input.promptLabel.trim(),
    promptLabelBn: input.promptLabelBn.trim(),
    title: input.title.trim(),
    titleBn: input.titleBn.trim(),
    salutation: input.salutation.trim(),
    salutationBn: input.salutationBn.trim(),
    body: input.body.trim(),
    bodyBn: input.bodyBn.trim(),
    signature: input.signature.trim(),
    signatureBn: input.signatureBn.trim(),
    sortOrder: input.sortOrder ?? 0,
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateFirestoreLetter(item: LoveLetterItem): Promise<void> {
  const colName = 'letters';
  const docId = String(item.id);
  try {
    await updateDoc(doc(db, colName, docId), {
      promptLabel: item.promptLabel.trim(),
      promptLabelBn: item.promptLabelBn.trim(),
      title: item.title.trim(),
      titleBn: item.titleBn.trim(),
      salutation: item.salutation.trim(),
      salutationBn: item.salutationBn.trim(),
      body: item.body.trim(),
      bodyBn: item.bodyBn.trim(),
      signature: item.signature.trim(),
      signatureBn: item.signatureBn.trim(),
      sortOrder: item.sortOrder ?? 0,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function deleteFirestoreLetter(id: string | number): Promise<void> {
  const colName = 'letters';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function createFirestoreSong(
  input: Omit<SongItem, 'id' | 'createdAt'>,
): Promise<SongItem> {
  const colName = 'songs';
  const payload = {
    title: input.title.trim(),
    titleBn: input.titleBn.trim(),
    artist: input.artist.trim(),
    artistBn: input.artistBn.trim(),
    coverUrl: input.coverUrl.trim(),
    audioUrl: input.audioUrl.trim(),
    storageFilename: input.storageFilename.trim(),
    durationSeconds: Number(input.durationSeconds) || 180,
    sortOrder: input.sortOrder ?? 0,
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateFirestoreSong(item: SongItem): Promise<void> {
  const colName = 'songs';
  const docId = String(item.id);
  try {
    await updateDoc(doc(db, colName, docId), {
      title: item.title.trim(),
      titleBn: item.titleBn.trim(),
      artist: item.artist.trim(),
      artistBn: item.artistBn.trim(),
      coverUrl: item.coverUrl.trim(),
      audioUrl: item.audioUrl.trim(),
      storageFilename: item.storageFilename.trim(),
      durationSeconds: Number(item.durationSeconds) || 180,
      sortOrder: item.sortOrder ?? 0,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function deleteFirestoreSong(id: string | number): Promise<void> {
  const colName = 'songs';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function createFirestoreFutureItem(
  input: Omit<FutureItem, 'id' | 'createdAt'>,
): Promise<FutureItem> {
  const colName = 'futureItems';
  const payload = {
    sectionType: input.sectionType,
    title: input.title.trim(),
    titleBn: input.titleBn.trim(),
    description: input.description.trim(),
    descriptionBn: input.descriptionBn.trim(),
    targetDate: input.targetDate.trim(),
    targetDateBn: input.targetDateBn.trim(),
    isFulfilled: Boolean(input.isFulfilled),
    sortOrder: input.sortOrder ?? 0,
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateFirestoreFutureItem(
  id: string | number,
  updates: Partial<Omit<FutureItem, 'id' | 'createdAt'>>,
): Promise<void> {
  const colName = 'futureItems';
  const docId = String(id);
  const clean: Record<string, unknown> = {};
  if (updates.sectionType !== undefined) clean.sectionType = updates.sectionType;
  if (updates.title !== undefined) clean.title = updates.title.trim();
  if (updates.titleBn !== undefined) clean.titleBn = updates.titleBn.trim();
  if (updates.description !== undefined) clean.description = updates.description.trim();
  if (updates.descriptionBn !== undefined) clean.descriptionBn = updates.descriptionBn.trim();
  if (updates.targetDate !== undefined) clean.targetDate = updates.targetDate.trim();
  if (updates.targetDateBn !== undefined) clean.targetDateBn = updates.targetDateBn.trim();
  if (updates.isFulfilled !== undefined) clean.isFulfilled = Boolean(updates.isFulfilled);
  if (updates.sortOrder !== undefined) clean.sortOrder = updates.sortOrder;

  try {
    await updateDoc(doc(db, colName, docId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function deleteFirestoreFutureItem(id: string | number): Promise<void> {
  const colName = 'futureItems';
  const docId = String(id);
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function syncFirestoreMember(user: AuthUser): Promise<AuthUser> {
  if (!user.uid || user.authType !== 'firebase') {
    return user;
  }
  const colName = 'members';
  const docRef = doc(db, colName, user.uid);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = snap.data() as Partial<MemberRecord>;
      return {
        ...user,
        role: existing.role === 'admin' ? 'admin' : user.role,
      };
    }
    const record: Omit<MemberRecord, 'id'> = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      createdAt: new Date().toISOString(),
    };
    await setDoc(docRef, record, { merge: true });
    return user;
  } catch {
    return user;
  }
}

export async function listFirestoreMembers(): Promise<MemberRecord[]> {
  return listCollection<Omit<MemberRecord, 'id'>>('members');
}

export async function updateFirestoreMemberRole(
  id: string | number,
  role: 'admin' | 'visitor',
): Promise<void> {
  const colName = 'members';
  const docId = String(id);
  try {
    await updateDoc(doc(db, colName, docId), { role });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${docId}`);
  }
}
