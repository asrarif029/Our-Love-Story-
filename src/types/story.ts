export type Language = 'en' | 'bn';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'visitor';
  authType: 'firebase' | 'passcode' | 'admin_password';
}

export interface EntranceInfo {
  siteTitle: string;
  siteTitleBn: string;
  tagline: string;
  taglineBn: string;
  welcomeTitle: string;
  welcomeTitleBn: string;
  welcomeMessage: string;
  welcomeMessageBn: string;
  hasVisitorPasscode: boolean;
  hasAdminPassword: boolean;
  hasEnvAdminPassword: boolean;
  hasAdminAccount: boolean;
}

export interface SiteSettings {
  id: string | number;
  siteTitle: string;
  siteTitleBn: string;
  tagline: string;
  taglineBn: string;
  partnerOneName: string;
  partnerOneNameBn: string;
  partnerTwoName: string;
  partnerTwoNameBn: string;
  relationshipStartDate: string;
  anniversaryDate: string;
  heroImageUrl: string;
  heroSubtitle: string;
  heroSubtitleBn: string;
  welcomeTitle: string;
  welcomeTitleBn: string;
  welcomeMessage: string;
  welcomeMessageBn: string;
  surpriseTitle: string;
  surpriseTitleBn: string;
  surpriseMessage: string;
  surpriseMessageBn: string;
  surprisePhotoUrl: string;
  surpriseWishes: string;
  surpriseWishesBn: string;
  finalTitle: string;
  finalTitleBn: string;
  finalMessage: string;
  finalMessageBn: string;
  finalWishes: string;
  finalWishesBn: string;
  isDemoContent: boolean;
  hasVisitorPasscode: boolean;
  hasAdminPassword: boolean;
  hasEnvAdminPassword: boolean;
  updatedAt: string;
}

export interface MemoryCategory {
  id: string | number;
  name: string;
  nameBn: string;
  sortOrder: number;
}

export interface MemoryItem {
  id: string | number;
  mediaType: 'photo' | 'video';
  title: string;
  titleBn: string;
  caption: string;
  captionBn: string;
  memoryDate: string;
  category: string;
  categoryBn: string;
  mediaUrl: string;
  storageFilename: string;
  createdAt: string;
}

export interface TimelineEventItem {
  id: string | number;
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
  createdAt: string;
}

export interface LoveLetterItem {
  id: string | number;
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
  createdAt: string;
}

export interface SongItem {
  id: string | number;
  title: string;
  titleBn: string;
  artist: string;
  artistBn: string;
  coverUrl: string;
  audioUrl: string;
  storageFilename: string;
  durationSeconds: number;
  sortOrder: number;
  createdAt: string;
}

export interface FutureItem {
  id: string | number;
  sectionType: 'dream' | 'place' | 'wishlist' | 'promise';
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  targetDate: string;
  targetDateBn: string;
  isFulfilled: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface StoryPayload {
  settings: SiteSettings;
  categories: MemoryCategory[];
  memories: MemoryItem[];
  timeline: TimelineEventItem[];
  letters: LoveLetterItem[];
  songs: SongItem[];
  futureItems: FutureItem[];
}

export interface MemberRecord {
  id: string | number;
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'visitor';
  createdAt: string;
}
