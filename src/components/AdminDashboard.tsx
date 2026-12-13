import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  Heart,
  Image as ImageIcon,
  Mail,
  Music,
  Plus,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { deleteFileFromSupabase, uploadFileToSupabase } from '../lib/supabase.ts';
import {
  createFirestoreCategory,
  createFirestoreFutureItem,
  createFirestoreLetter,
  createFirestoreMemory,
  createFirestoreSong,
  createFirestoreTimeline,
  deleteFirestoreCategory,
  deleteFirestoreFutureItem,
  deleteFirestoreLetter,
  deleteFirestoreMemory,
  deleteFirestoreSong,
  deleteFirestoreTimeline,
  formatFriendlyFirestoreError,
  listFirestoreMembers,
  saveFirestoreSettings,
  updateFirestoreFutureItem,
  updateFirestoreLetter,
  updateFirestoreMemberRole,
  updateFirestoreMemory,
  updateFirestoreSong,
  updateFirestoreTimeline,
} from '../lib/firestore-story.ts';
import { DEFAULT_MEMORY_CATEGORIES } from '../lib/default-categories.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, pickText } from '../i18n/translations.ts';
import type {
  AuthUser,
  FutureItem,
  LoveLetterItem,
  MemberRecord,
  MemoryItem,
  SongItem,
  StoryPayload,
  TimelineEventItem,
} from '../types/story.ts';
import { SecureImage } from './SecureMedia.tsx';
import { CategorySelector } from './CategorySelector.tsx';

interface AdminDashboardProps {
  story: StoryPayload;
  currentUser: AuthUser;
  onRefresh: () => Promise<void>;
  onBackToStory: () => void;
}

type AdminTab =
  | 'settings'
  | 'memories'
  | 'timeline'
  | 'letters'
  | 'music'
  | 'surprise'
  | 'future'
  | 'members';

const MILESTONE_BN_DEFAULTS: Record<string, string> = {
  'First Meeting': 'প্রথম দেখা',
  'First Conversation': 'প্রথম কথা',
  'First Date': 'প্রথম ডেট',
  'Special Moment': 'বিশেষ মুহূর্ত',
  'Important Anniversary': 'গুরুত্বপূর্ণ বার্ষিকী',
  'Future Memory': 'আগামীর স্মৃতি',
};

const ADMIN_COPY = {
  en: {
    signedInAs: 'Signed in as',
    edit: 'Edit',
    delete: 'Delete',
    saveChanges: 'Save Changes',
    cancel: 'Cancel',
    editing: 'Editing',
    upload: 'Upload',
    fields: {
      siteTitle: 'Website Title (English)',
      siteTitleBn: 'Website Title (বাংলা)',
      tagline: 'Main Tagline (English)',
      taglineBn: 'Main Tagline (বাংলা)',
      partnerOne: 'Partner One Name (English)',
      partnerOneBn: 'Partner One Name (বাংলা)',
      partnerTwo: 'Partner Two Name (English)',
      partnerTwoBn: 'Partner Two Name (বাংলা)',
      startDate: 'Relationship Start Date & Time',
      anniversaryDate: 'Anniversary Date',
      heroSubtitle: 'Hero Subtitle (English)',
      heroSubtitleBn: 'Hero Subtitle (বাংলা)',
      heroPhotoUrl: 'Hero Photograph URL',
      uploadHeroPhoto: 'Upload New Hero Photo',
      welcomeTitle: 'Welcome Gate Title (English)',
      welcomeTitleBn: 'Welcome Gate Title (বাংলা)',
      welcomeMessage: 'Welcome Gate Message (English)',
      welcomeMessageBn: 'Welcome Gate Message (বাংলা)',
      passcodePlaceholderKeep: 'Leave blank to keep existing passcode',
      passcodePlaceholderNew: 'Set a private passcode (4+ characters)',
      adminPassPlaceholder: 'Leave blank to keep claimed admin password (6+ chars)',
    },
    categoriesHeading: 'Photo Categories',
    categoryEnPlaceholder: 'Category name in English (e.g. Paris Trip)',
    categoryBnPlaceholder: 'Category name in Bengali (e.g. প্যারিস ভ্রমণ)',
    addCategory: 'Add Category',
    uploadMemoryHeading: 'Upload Photo or Video Memory',
    mediaType: 'Media Type',
    photoOpt: 'Photograph',
    videoOpt: 'Video Reel',
    dateLabel: 'Date',
    categoryLabel: 'Category',
    mediaUrlLabel: 'Media URL (or upload file)',
    uploadPrivateFile: 'Upload Private File',
    titleEn: 'Title (English)',
    titleBn: 'Title (বাংলা)',
    captionEn: 'Caption (English)',
    captionBn: 'Caption (বাংলা)',
    addMemory: 'Add Memory',
    timelineHeading: 'Add Timeline Milestone',
    milestoneTypeEn: 'Milestone Type (English)',
    milestoneTypeBn: 'Milestone Type (বাংলা)',
    locationEn: 'Location (English, optional)',
    locationBn: 'Location (বাংলা, optional)',
    descEn: 'Description (English)',
    descBn: 'Description (বাংলা)',
    addMilestone: 'Add Milestone',
    letterHeading: 'Write New Love Letter',
    promptEn: 'Open When Label (English)',
    promptBn: 'Open When Label (বাংলা)',
    salutationEn: 'Salutation (English)',
    salutationBn: 'Salutation (বাংলা)',
    signatureEn: 'Signature (English)',
    signatureBn: 'Signature (বাংলা)',
    bodyEn: 'Letter Body (English)',
    bodyBn: 'Letter Body (বাংলা)',
    saveLetter: 'Save Letter',
    musicHeading: 'Add Song to Soundtrack',
    artistEn: 'Artist Name (English)',
    artistBn: 'Artist Name (বাংলা)',
    durationLabel: 'Duration (seconds)',
    coverUrlPlaceholder: 'Album artwork URL',
    audioUrlPlaceholder: 'Audio URL (leave blank for ambient piano)',
    uploadAudio: 'Upload Audio (MP3/WAV)',
    addSong: 'Add Song',
    customAudio: 'Custom Audio',
    ambientAudio: 'Ambient Piano Synth',
    surpriseHeading: 'Special Surprise Gift',
    surpriseTitleEn: 'Surprise Title (English)',
    surpriseTitleBn: 'Surprise Title (বাংলা)',
    surprisePhotoUrl: 'Surprise Photo URL',
    surpriseMsgEn: 'Surprise Reveal Message (English)',
    surpriseMsgBn: 'Surprise Reveal Message (বাংলা)',
    surpriseWishesEn: 'Anniversary Special Wishes (English)',
    surpriseWishesBn: 'Anniversary Special Wishes (বাংলা)',
    finalHeading: 'Final Closing Message',
    finalTitleEn: 'Final Closing Heading (English)',
    finalTitleBn: 'Final Closing Heading (বাংলা)',
    finalMsgEn: 'Final Romantic Message (English)',
    finalMsgBn: 'Final Romantic Message (বাংলা)',
    finalWishesEn: 'Closing Signature Wish (English)',
    finalWishesBn: 'Closing Signature Wish (বাংলা)',
    saveSurprise: 'Save Surprise & Closing Messages',
    futureHeading: 'Add Dream, Destination, Wish, or Promise',
    targetDateEn: 'Target Season/Year (English, optional)',
    targetDateBn: 'Target Season/Year (বাংলা, optional)',
    addEntry: 'Add Entry',
    markUpcoming: 'Mark Upcoming',
    markFulfilled: 'Mark Fulfilled',
    membersHeading: 'Authenticated Members & Roles',
    membersDesc:
      'Manage which Google accounts have Admin role privileges versus Visitor read-only access.',
    membersEmpty: 'No Google accounts have signed in yet.',
    roleLabel: 'Role:',
    setVisitor: 'Set as Visitor',
    promoteAdmin: 'Promote to Admin',
    messages: {
      settingsSaved: 'Website settings saved.',
      imageUploaded: 'Image uploaded to Supabase Storage and saved to Firestore.',
      mediaUploaded: 'Media uploaded to Supabase Storage. Complete details and click Add Memory.',
      categoryAdded: 'Category added.',
      categoryRemoved: 'Category removed.',
      memoryAdded: 'Memory added to gallery.',
      memoryUpdated: 'Memory updated.',
      memoryDeleted: 'Memory deleted.',
      timelineAdded: 'Timeline milestone added.',
      timelineUpdated: 'Timeline event updated.',
      timelineDeleted: 'Timeline event deleted.',
      letterAdded: 'Love letter sealed and added.',
      letterUpdated: 'Love letter updated.',
      letterDeleted: 'Love letter removed.',
      audioUploaded: 'Audio track uploaded privately. Fill in details and click Add Song.',
      songAdded: 'Song added to playlist.',
      songUpdated: 'Song updated.',
      songDeleted: 'Song removed.',
      futureAdded: 'Future item added.',
      futureUpdated: 'Future item updated.',
      futureDeleted: 'Item removed.',
    },
  },
  bn: {
    signedInAs: 'প্রবেশকৃত অ্যাকাউন্ট',
    edit: 'সম্পাদনা',
    delete: 'মুছে ফেলুন',
    saveChanges: 'পরিবর্তন সংরক্ষণ করুন',
    cancel: 'বাতিল',
    editing: 'সম্পাদনা চলছে',
    upload: 'আপলোড',
    fields: {
      siteTitle: 'ওয়েবসাইটের শিরোনাম (English)',
      siteTitleBn: 'ওয়েবসাইটের শিরোনাম (বাংলা)',
      tagline: 'মূল ট্যাগলাইন (English)',
      taglineBn: 'মূল ট্যাগলাইন (বাংলা)',
      partnerOne: 'প্রথম সঙ্গীর নাম (English)',
      partnerOneBn: 'প্রথম সঙ্গীর নাম (বাংলা)',
      partnerTwo: 'দ্বিতীয় সঙ্গীর নাম (English)',
      partnerTwoBn: 'দ্বিতীয় সঙ্গীর নাম (বাংলা)',
      startDate: 'সম্পর্ক শুরুর তারিখ ও সময়',
      anniversaryDate: 'বার্ষিকীর তারিখ',
      heroSubtitle: 'প্রচ্ছদ উপশিরোনাম (English)',
      heroSubtitleBn: 'প্রচ্ছদ উপশিরোনাম (বাংলা)',
      heroPhotoUrl: 'প্রচ্ছদ ছবির লিংক',
      uploadHeroPhoto: 'নতুন প্রচ্ছদ ছবি আপলোড',
      welcomeTitle: 'প্রবেশদ্বারের শিরোনাম (English)',
      welcomeTitleBn: 'প্রবেশদ্বারের শিরোনাম (বাংলা)',
      welcomeMessage: 'প্রবেশদ্বারের বার্তা (English)',
      welcomeMessageBn: 'প্রবেশদ্বারের বার্তা (বাংলা)',
      passcodePlaceholderKeep: 'পূর্বের পাসকোড রাখতে ফাঁকা রাখুন',
      passcodePlaceholderNew: 'কমপক্ষে ৪ অক্ষরের পাসকোড দিন',
      adminPassPlaceholder: 'পূর্বের পাসওয়ার্ড রাখতে ফাঁকা রাখুন (৬+ অক্ষর)',
    },
    categoriesHeading: 'ছবির বিভাগসমূহ',
    categoryEnPlaceholder: 'ইংরেজিতে বিভাগের নাম (যেমন Paris Trip)',
    categoryBnPlaceholder: 'বাংলায় বিভাগের নাম (যেমন প্যারিস ভ্রমণ)',
    addCategory: 'বিভাগ যোগ করুন',
    uploadMemoryHeading: 'ছবি বা ভিডিও স্মৃতি যোগ করুন',
    mediaType: 'মিডিয়ার ধরন',
    photoOpt: 'স্থিরচিত্র',
    videoOpt: 'ভিডিও স্মৃতি',
    dateLabel: 'তারিখ',
    categoryLabel: 'বিভাগ',
    mediaUrlLabel: 'মিডিয়া লিংক (অথবা ফাইল আপলোড)',
    uploadPrivateFile: 'গোপন ফাইল আপলোড',
    titleEn: 'শিরোনাম (English)',
    titleBn: 'শিরোনাম (বাংলা)',
    captionEn: 'ক্যাপশন (English)',
    captionBn: 'ক্যাপশন (বাংলা)',
    addMemory: 'স্মৃতি যোগ করুন',
    timelineHeading: 'নতুন মাইলফলক যোগ করুন',
    milestoneTypeEn: 'মাইলফলকের ধরন (English)',
    milestoneTypeBn: 'মাইলফলকের ধরন (বাংলা)',
    locationEn: 'স্থান (English, ঐচ্ছিক)',
    locationBn: 'স্থান (বাংলা, ঐচ্ছিক)',
    descEn: 'বিবরণ (English)',
    descBn: 'বিবরণ (বাংলা)',
    addMilestone: 'মাইলফলক যোগ করুন',
    letterHeading: 'নতুন ভালোবাসার চিঠি লিখুন',
    promptEn: 'খামের লেবেল (English)',
    promptBn: 'খামের লেবেল (বাংলা)',
    salutationEn: 'সম্বোধন (English)',
    salutationBn: 'সম্বোধন (বাংলা)',
    signatureEn: 'স্বাক্ষর (English)',
    signatureBn: 'স্বাক্ষর (বাংলা)',
    bodyEn: 'চিঠির মূল কথা (English)',
    bodyBn: 'চিঠির মূল কথা (বাংলা)',
    saveLetter: 'চিঠি সংরক্ষণ করুন',
    musicHeading: 'প্লেলিস্টে নতুন গান যোগ করুন',
    artistEn: 'শিল্পীর নাম (English)',
    artistBn: 'শিল্পীর নাম (বাংলা)',
    durationLabel: 'সময়কাল (সেকেন্ড)',
    coverUrlPlaceholder: 'অ্যালবাম কভার ছবির লিংক',
    audioUrlPlaceholder: 'অডিও লিংক (অ্যাম্বিয়েন্ট পিয়ানোর জন্য ফাঁকা রাখুন)',
    uploadAudio: 'অডিও আপলোড (MP3/WAV)',
    addSong: 'গান যোগ করুন',
    customAudio: 'কাস্টম অডিও',
    ambientAudio: 'অ্যাম্বিয়েন্ট পিয়ানো সুর',
    surpriseHeading: 'বিশেষ বার্ষিকী চমক',
    surpriseTitleEn: 'চমকের শিরোনাম (English)',
    surpriseTitleBn: 'চমকের শিরোনাম (বাংলা)',
    surprisePhotoUrl: 'চমকের ছবির লিংক',
    surpriseMsgEn: 'চমকের মূল বার্তা (English)',
    surpriseMsgBn: 'চমকের মূল বার্তা (বাংলা)',
    surpriseWishesEn: 'বার্ষিকীর বিশেষ শুভেচ্ছা (English)',
    surpriseWishesBn: 'বার্ষিকীর বিশেষ শুভেচ্ছা (বাংলা)',
    finalHeading: 'সমাপনী ভালোবাসার বার্তা',
    finalTitleEn: 'সমাপনী শিরোনাম (English)',
    finalTitleBn: 'সমাপনী শিরোনাম (বাংলা)',
    finalMsgEn: 'সমাপনী বার্তা (English)',
    finalMsgBn: 'সমাপনী বার্তা (বাংলা)',
    finalWishesEn: 'সমাপনী শুভেচ্ছা স্বাক্ষর (English)',
    finalWishesBn: 'সমাপনী শুভেচ্ছা স্বাক্ষর (বাংলা)',
    saveSurprise: 'চমক ও সমাপনী বার্তা সংরক্ষণ করুন',
    futureHeading: 'আগামীর স্বপ্ন, গন্তব্য, ইচ্ছে বা অঙ্গীকার যোগ করুন',
    targetDateEn: 'সম্ভাব্য সময় (English, ঐচ্ছিক)',
    targetDateBn: 'সম্ভাব্য সময় (বাংলা, ঐচ্ছিক)',
    addEntry: 'নতুন এন্ট্রি যোগ করুন',
    markUpcoming: 'অপেক্ষায় রাখুন',
    markFulfilled: 'পূর্ণ হিসেবে চিহ্নিত করুন',
    membersHeading: 'প্রবেশাধিকার ও সদস্যবৃন্দ',
    membersDesc: 'কোন গুগল অ্যাকাউন্টগুলো অ্যাডমিন বা অতিথি হিসেবে প্রবেশাধিকার পাবে তা পরিচালনা করুন।',
    membersEmpty: 'এখনও কোনো গুগল অ্যাকাউন্ট সাইন ইন করেনি।',
    roleLabel: 'ভূমিকা:',
    setVisitor: 'অতিথি হিসেবে নির্ধারণ করুন',
    promoteAdmin: 'অ্যাডমিন হিসেবে উন্নীত করুন',
    messages: {
      settingsSaved: 'ওয়েবসাইটের সেটিংস সংরক্ষণ করা হয়েছে।',
      imageUploaded: 'ছবিটি Supabase Storage-এ আপলোড হয়ে Firestore-এ সংরক্ষিত হয়েছে।',
      mediaUploaded: 'ফাইলটি Supabase Storage-এ আপলোড হয়েছে। তথ্য পূরণ করে স্মৃতি যোগ করুন।',
      categoryAdded: 'বিভাগ যোগ করা হয়েছে।',
      categoryRemoved: 'বিভাগ মুছে ফেলা হয়েছে।',
      memoryAdded: 'গ্যালারিতে স্মৃতি যোগ করা হয়েছে।',
      memoryUpdated: 'স্মৃতি হালনাগাদ করা হয়েছে।',
      memoryDeleted: 'স্মৃতি মুছে ফেলা হয়েছে।',
      timelineAdded: 'দিনলিপিতে মাইলফলক যোগ করা হয়েছে।',
      timelineUpdated: 'মাইলফলক হালনাগাদ করা হয়েছে।',
      timelineDeleted: 'মাইলফলক মুছে ফেলা হয়েছে।',
      letterAdded: 'ভালোবাসার চিঠি সিলমোহর করে সংরক্ষণ করা হয়েছে।',
      letterUpdated: 'চিঠি হালনাগাদ করা হয়েছে।',
      letterDeleted: 'চিঠি মুছে ফেলা হয়েছে।',
      audioUploaded: 'অডিও ট্র্যাক আপলোড হয়েছে। তথ্য দিয়ে গান যোগ করুন।',
      songAdded: 'প্লেলিস্টে গান যোগ করা হয়েছে।',
      songUpdated: 'গানের তথ্য হালনাগাদ করা হয়েছে।',
      songDeleted: 'গান মুছে ফেলা হয়েছে।',
      futureAdded: 'আগামীর পরিকল্পনায় যোগ করা হয়েছে।',
      futureUpdated: 'পরিকল্পনা হালনাগাদ করা হয়েছে।',
      futureDeleted: 'এন্ট্রি মুছে ফেলা হয়েছে।',
    },
  },
} as const;

export function AdminDashboard({
  story,
  currentUser,
  onRefresh,
  onBackToStory,
}: AdminDashboardProps) {
  const { lang, t } = useLanguage();
  const copy = ADMIN_COPY[lang];

  const [tab, setTab] = useState<AdminTab>('settings');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Settings state (English + Bengali)
  const [settingsForm, setSettingsForm] = useState({
    siteTitle: story.settings.siteTitle,
    siteTitleBn: story.settings.siteTitleBn,
    tagline: story.settings.tagline,
    taglineBn: story.settings.taglineBn,
    partnerOneName: story.settings.partnerOneName,
    partnerOneNameBn: story.settings.partnerOneNameBn,
    partnerTwoName: story.settings.partnerTwoName,
    partnerTwoNameBn: story.settings.partnerTwoNameBn,
    relationshipStartDate: story.settings.relationshipStartDate,
    anniversaryDate: story.settings.anniversaryDate,
    heroImageUrl: story.settings.heroImageUrl,
    heroSubtitle: story.settings.heroSubtitle,
    heroSubtitleBn: story.settings.heroSubtitleBn,
    welcomeTitle: story.settings.welcomeTitle,
    welcomeTitleBn: story.settings.welcomeTitleBn,
    welcomeMessage: story.settings.welcomeMessage,
    welcomeMessageBn: story.settings.welcomeMessageBn,
    surpriseTitle: story.settings.surpriseTitle,
    surpriseTitleBn: story.settings.surpriseTitleBn,
    surpriseMessage: story.settings.surpriseMessage,
    surpriseMessageBn: story.settings.surpriseMessageBn,
    surprisePhotoUrl: story.settings.surprisePhotoUrl,
    surpriseWishes: story.settings.surpriseWishes,
    surpriseWishesBn: story.settings.surpriseWishesBn,
    finalTitle: story.settings.finalTitle,
    finalTitleBn: story.settings.finalTitleBn,
    finalMessage: story.settings.finalMessage,
    finalMessageBn: story.settings.finalMessageBn,
    finalWishes: story.settings.finalWishes,
    finalWishesBn: story.settings.finalWishesBn,
    newVisitorPasscode: '',
    newAdminPassword: '',
  });

  useEffect(() => {
    setSettingsForm((prev) => ({
      ...prev,
      siteTitle: story.settings.siteTitle,
      siteTitleBn: story.settings.siteTitleBn,
      tagline: story.settings.tagline,
      taglineBn: story.settings.taglineBn,
      partnerOneName: story.settings.partnerOneName,
      partnerOneNameBn: story.settings.partnerOneNameBn,
      partnerTwoName: story.settings.partnerTwoName,
      partnerTwoNameBn: story.settings.partnerTwoNameBn,
      relationshipStartDate: story.settings.relationshipStartDate,
      anniversaryDate: story.settings.anniversaryDate,
      heroImageUrl: story.settings.heroImageUrl,
      heroSubtitle: story.settings.heroSubtitle,
      heroSubtitleBn: story.settings.heroSubtitleBn,
      welcomeTitle: story.settings.welcomeTitle,
      welcomeTitleBn: story.settings.welcomeTitleBn,
      welcomeMessage: story.settings.welcomeMessage,
      welcomeMessageBn: story.settings.welcomeMessageBn,
      surpriseTitle: story.settings.surpriseTitle,
      surpriseTitleBn: story.settings.surpriseTitleBn,
      surpriseMessage: story.settings.surpriseMessage,
      surpriseMessageBn: story.settings.surpriseMessageBn,
      surprisePhotoUrl: story.settings.surprisePhotoUrl,
      surpriseWishes: story.settings.surpriseWishes,
      surpriseWishesBn: story.settings.surpriseWishesBn,
      finalTitle: story.settings.finalTitle,
      finalTitleBn: story.settings.finalTitleBn,
      finalMessage: story.settings.finalMessage,
      finalMessageBn: story.settings.finalMessageBn,
      finalWishes: story.settings.finalWishes,
      finalWishesBn: story.settings.finalWishesBn,
    }));
  }, [story.settings]);

  // Memory forms
  const [newCategory, setNewCategory] = useState('');
  const [newCategoryBn, setNewCategoryBn] = useState('');
  const [newMemory, setNewMemory] = useState({
    mediaType: 'photo' as 'photo' | 'video',
    title: '',
    titleBn: '',
    caption: '',
    captionBn: '',
    memoryDate: new Date().toISOString().slice(0, 10),
    category: story.categories[0]?.name || DEFAULT_MEMORY_CATEGORIES[0].name,
    categoryBn: story.categories[0]?.nameBn || DEFAULT_MEMORY_CATEGORIES[0].nameBn,
    mediaUrl: '',
    storageFilename: '',
  });
  const [editingMemory, setEditingMemory] = useState<MemoryItem | null>(null);

  useEffect(() => {
    if (story.categories.length === 0) return;
    const match = story.categories.find((c) => c.name === newMemory.category);
    if (!match) {
      setNewMemory((prev) => ({
        ...prev,
        category: story.categories[0].name,
        categoryBn: story.categories[0].nameBn || '',
      }));
    } else if (match.nameBn !== newMemory.categoryBn) {
      setNewMemory((prev) => ({
        ...prev,
        categoryBn: match.nameBn || '',
      }));
    }
  }, [story.categories, newMemory.category, newMemory.categoryBn]);

  // Timeline forms
  const [newTimeline, setNewTimeline] = useState({
    milestoneType: 'Special Moment',
    milestoneTypeBn: 'বিশেষ মুহূর্ত',
    title: '',
    titleBn: '',
    eventDate: new Date().toISOString().slice(0, 10),
    location: '',
    locationBn: '',
    description: '',
    descriptionBn: '',
    sortOrder: story.timeline.length + 1,
  });
  const [editingTimeline, setEditingTimeline] = useState<TimelineEventItem | null>(null);

  // Letter forms
  const [newLetter, setNewLetter] = useState({
    promptLabel: 'Open When You...',
    promptLabelBn: 'খোলো যখন...',
    title: '',
    titleBn: '',
    salutation: 'My Dearest,',
    salutationBn: 'প্রিয়তম,',
    body: '',
    bodyBn: '',
    signature: 'Forever Yours',
    signatureBn: 'চিরকাল তোমারই',
    sortOrder: story.letters.length + 1,
  });
  const [editingLetter, setEditingLetter] = useState<LoveLetterItem | null>(null);

  // Song forms
  const [newSong, setNewSong] = useState({
    title: '',
    titleBn: '',
    artist: '',
    artistBn: '',
    coverUrl: '',
    audioUrl: '',
    storageFilename: '',
    durationSeconds: 195,
  });
  const [editingSong, setEditingSong] = useState<SongItem | null>(null);

  // Future forms
  const [newFuture, setNewFuture] = useState({
    sectionType: 'dream' as FutureItem['sectionType'],
    title: '',
    titleBn: '',
    description: '',
    descriptionBn: '',
    targetDate: '',
    targetDateBn: '',
    isFulfilled: false,
  });
  const [editingFuture, setEditingFuture] = useState<FutureItem | null>(null);

  // Members & quick passcode
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [quickPasscode, setQuickPasscode] = useState('');

  function notify(msg: string) {
    setErrorMsg('');
    setStatusMsg(msg);
  }

  function fail(msg: string) {
    setStatusMsg('');
    setErrorMsg(msg);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveFirestoreSettings(settingsForm);
      setSettingsForm((p) => ({ ...p, newVisitorPasscode: '', newAdminPassword: '' }));
      await onRefresh();
      notify(copy.messages.settingsSaved);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to save settings.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDirectImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    targetField: 'heroImageUrl' | 'surprisePhotoUrl',
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const folder = targetField === 'heroImageUrl' ? 'hero' : 'surprise';
      const uploaded = await uploadFileToSupabase(file, folder);
      setSettingsForm((prev) => ({ ...prev, [targetField]: uploaded.url }));
      await saveFirestoreSettings({ [targetField]: uploaded.url });
      await onRefresh();
      notify(copy.messages.imageUploaded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Upload failed.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleMemoryFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadFileToSupabase(file, 'memories');
      const isVideo = file.type.startsWith('video/');
      setNewMemory((prev) => ({
        ...prev,
        mediaType: isVideo ? 'video' : 'photo',
        mediaUrl: uploaded.url,
        storageFilename: uploaded.filename,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
      }));
      notify(copy.messages.mediaUploaded);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function createCategoryInline(
    name: string,
    nameBn: string,
  ): Promise<{ name: string; nameBn: string } | null> {
    const created = await createFirestoreCategory({
      name: name.trim(),
      nameBn: nameBn.trim(),
      sortOrder: story.categories.length + 1,
    });
    await onRefresh();
    notify(copy.messages.categoryAdded);
    return {
      name: created.name,
      nameBn: created.nameBn,
    };
  }

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setBusy(true);
    try {
      await createCategoryInline(newCategory.trim(), newCategoryBn.trim());
      setNewCategory('');
      setNewCategoryBn('');
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to add category.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCategory(id: string | number) {
    setBusy(true);
    try {
      await deleteFirestoreCategory(id);
      await onRefresh();
      notify(copy.messages.categoryRemoved);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete category.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateMemory(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createFirestoreMemory(newMemory);
      setNewMemory({
        mediaType: 'photo',
        title: '',
        titleBn: '',
        caption: '',
        captionBn: '',
        memoryDate: new Date().toISOString().slice(0, 10),
        category: story.categories[0]?.name || DEFAULT_MEMORY_CATEGORIES[0].name,
        categoryBn: story.categories[0]?.nameBn || DEFAULT_MEMORY_CATEGORIES[0].nameBn,
        mediaUrl: '',
        storageFilename: '',
      });
      await onRefresh();
      notify(copy.messages.memoryAdded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to create memory.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEditedMemory(e: FormEvent) {
    e.preventDefault();
    if (!editingMemory) return;
    setBusy(true);
    try {
      await updateFirestoreMemory(editingMemory);
      setEditingMemory(null);
      await onRefresh();
      notify(copy.messages.memoryUpdated);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update memory.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteMemory(id: string | number) {
    setBusy(true);
    try {
      const target = story.memories.find((m) => m.id === id);
      await deleteFirestoreMemory(id);
      if (target?.storageFilename) {
        await deleteFileFromSupabase(target.storageFilename);
      }
      await onRefresh();
      notify(copy.messages.memoryDeleted);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete memory.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTimeline(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createFirestoreTimeline(newTimeline);
      setNewTimeline({
        milestoneType: 'Special Moment',
        milestoneTypeBn: 'বিশেষ মুহূর্ত',
        title: '',
        titleBn: '',
        eventDate: new Date().toISOString().slice(0, 10),
        location: '',
        locationBn: '',
        description: '',
        descriptionBn: '',
        sortOrder: story.timeline.length + 2,
      });
      await onRefresh();
      notify(copy.messages.timelineAdded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to add timeline event.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTimeline(e: FormEvent) {
    e.preventDefault();
    if (!editingTimeline) return;
    setBusy(true);
    try {
      await updateFirestoreTimeline(editingTimeline);
      setEditingTimeline(null);
      await onRefresh();
      notify(copy.messages.timelineUpdated);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update timeline event.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTimeline(id: string | number) {
    setBusy(true);
    try {
      await deleteFirestoreTimeline(id);
      await onRefresh();
      notify(copy.messages.timelineDeleted);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete timeline event.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateLetter(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createFirestoreLetter(newLetter);
      setNewLetter({
        promptLabel: 'Open When You...',
        promptLabelBn: 'খোলো যখন...',
        title: '',
        titleBn: '',
        salutation: 'My Dearest,',
        salutationBn: 'প্রিয়তম,',
        body: '',
        bodyBn: '',
        signature: 'Forever Yours',
        signatureBn: 'চিরকাল তোমারই',
        sortOrder: story.letters.length + 2,
      });
      await onRefresh();
      notify(copy.messages.letterAdded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to save letter.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveLetter(e: FormEvent) {
    e.preventDefault();
    if (!editingLetter) return;
    setBusy(true);
    try {
      await updateFirestoreLetter(editingLetter);
      setEditingLetter(null);
      await onRefresh();
      notify(copy.messages.letterUpdated);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update letter.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteLetter(id: string | number) {
    setBusy(true);
    try {
      await deleteFirestoreLetter(id);
      await onRefresh();
      notify(copy.messages.letterDeleted);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete letter.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSongAudioUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadFileToSupabase(file, 'music');
      setNewSong((prev) => ({
        ...prev,
        audioUrl: uploaded.url,
        storageFilename: uploaded.filename,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
      }));
      notify(copy.messages.audioUploaded);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSongCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadFileToSupabase(file, 'covers');
      setNewSong((prev) => ({
        ...prev,
        coverUrl: uploaded.url,
      }));
      notify(copy.messages.mediaUploaded);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Cover image upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSong(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createFirestoreSong({
        ...newSong,
        sortOrder: story.songs.length + 1,
      });
      setNewSong({
        title: '',
        titleBn: '',
        artist: '',
        artistBn: '',
        coverUrl: '',
        audioUrl: '',
        storageFilename: '',
        durationSeconds: 195,
      });
      await onRefresh();
      notify(copy.messages.songAdded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to add song.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSong(e: FormEvent) {
    e.preventDefault();
    if (!editingSong) return;
    setBusy(true);
    try {
      await updateFirestoreSong(editingSong);
      setEditingSong(null);
      await onRefresh();
      notify(copy.messages.songUpdated);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update song.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSong(id: string | number) {
    setBusy(true);
    try {
      const target = story.songs.find((s) => s.id === id);
      await deleteFirestoreSong(id);
      if (target?.storageFilename) {
        await deleteFileFromSupabase(target.storageFilename);
      }
      await onRefresh();
      notify(copy.messages.songDeleted);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete song.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateFuture(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createFirestoreFutureItem({
        ...newFuture,
        sortOrder: story.futureItems.length + 1,
      });
      setNewFuture({
        sectionType: 'dream',
        title: '',
        titleBn: '',
        description: '',
        descriptionBn: '',
        targetDate: '',
        targetDateBn: '',
        isFulfilled: false,
      });
      await onRefresh();
      notify(copy.messages.futureAdded);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to add future item.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveFuture(e: FormEvent) {
    e.preventDefault();
    if (!editingFuture) return;
    setBusy(true);
    try {
      await updateFirestoreFutureItem(editingFuture.id, editingFuture);
      setEditingFuture(null);
      await onRefresh();
      notify(copy.messages.futureUpdated);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update future item.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleFulfilled(item: FutureItem) {
    setBusy(true);
    try {
      await updateFirestoreFutureItem(item.id, { isFulfilled: !item.isFulfilled });
      await onRefresh();
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update status.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteFuture(id: string | number) {
    setBusy(true);
    try {
      await deleteFirestoreFutureItem(id);
      await onRefresh();
      notify(copy.messages.futureDeleted);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to delete item.'));
    } finally {
      setBusy(false);
    }
  }

  async function loadMembers() {
    try {
      const list = await listFirestoreMembers();
      setMembers(list);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to load member accounts.'));
    }
  }

  useEffect(() => {
    if (tab === 'members') {
      void loadMembers();
    }
  }, [tab]);

  async function handleToggleRole(member: MemberRecord) {
    const nextRole = member.role === 'admin' ? 'visitor' : 'admin';
    setBusy(true);
    try {
      await updateFirestoreMemberRole(member.id, nextRole);
      await loadMembers();
      notify(`${member.email} -> ${nextRole}`);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to update role.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveQuickPasscode(e: FormEvent) {
    e.preventDefault();
    const trimmed = quickPasscode.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await saveFirestoreSettings({ newVisitorPasscode: trimmed });
      setQuickPasscode('');
      await onRefresh();
      notify(copy.messages.settingsSaved);
    } catch (err) {
      fail(formatFriendlyFirestoreError(err, 'Failed to save passcode.'));
    } finally {
      setBusy(false);
    }
  }

  const tabs: Array<{ key: AdminTab; label: string; icon: typeof Shield }> = [
    { key: 'settings', label: t.admin.tabs.settings, icon: Shield },
    { key: 'memories', label: t.admin.tabs.memories, icon: ImageIcon },
    { key: 'timeline', label: t.admin.tabs.timeline, icon: Heart },
    { key: 'letters', label: t.admin.tabs.letters, icon: Mail },
    { key: 'music', label: t.admin.tabs.music, icon: Music },
    { key: 'surprise', label: t.admin.tabs.surprise, icon: Sparkles },
    { key: 'future', label: t.admin.tabs.future, icon: Check },
    { key: 'members', label: t.admin.tabs.members, icon: Users },
  ];

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#24151D]/90 border border-[#D4AF70]/25 text-[#F4E9E9] placeholder:text-[#F4E9E9]/35 text-sm focus:outline-none focus:border-[#D4AF70]';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-[#D4AF70]/20">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70]">
            {t.admin.studioKicker} · {copy.signedInAs} {currentUser.email}
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-[#F4E9E9]">
            {t.admin.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToStory}
          className="px-5 py-2.5 rounded-xl border border-[#D4AF70]/40 text-sm text-[#F4E9E9] hover:bg-[#3B202D] transition-colors self-start sm:self-auto"
        >
          {t.admin.returnBtn}
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="mt-6 rounded-xl bg-[#3B202D] border border-[#D4AF70]/45 px-4 py-3 text-sm text-[#F4E9E9]"
        >
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="mt-6 rounded-xl bg-[#24151D] border border-[#E7A6B9]/60 px-4 py-3 text-sm text-[#E7A6B9]"
        >
          {errorMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setStatusMsg('');
                setErrorMsg('');
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#D4AF70] text-[#24151D]'
                  : 'glass-wine text-[#F4E9E9]/80 hover:text-[#F4E9E9]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SETTINGS & DATES */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="mt-8 glass-wine rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.siteTitle}
              </label>
              <input
                type="text"
                value={settingsForm.siteTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, siteTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.siteTitleBn}
              </label>
              <input
                type="text"
                value={settingsForm.siteTitleBn}
                onChange={(e) => setSettingsForm({ ...settingsForm, siteTitleBn: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.tagline}
              </label>
              <input
                type="text"
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.taglineBn}
              </label>
              <input
                type="text"
                value={settingsForm.taglineBn}
                onChange={(e) => setSettingsForm({ ...settingsForm, taglineBn: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.partnerOne}
              </label>
              <input
                type="text"
                value={settingsForm.partnerOneName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, partnerOneName: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.partnerOneBn}
              </label>
              <input
                type="text"
                value={settingsForm.partnerOneNameBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, partnerOneNameBn: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.partnerTwo}
              </label>
              <input
                type="text"
                value={settingsForm.partnerTwoName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, partnerTwoName: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.partnerTwoBn}
              </label>
              <input
                type="text"
                value={settingsForm.partnerTwoNameBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, partnerTwoNameBn: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.startDate}
              </label>
              <input
                type="datetime-local"
                value={settingsForm.relationshipStartDate.slice(0, 16)}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, relationshipStartDate: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.anniversaryDate}
              </label>
              <input
                type="date"
                value={settingsForm.anniversaryDate.slice(0, 10)}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, anniversaryDate: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.heroSubtitle}
              </label>
              <textarea
                rows={2}
                value={settingsForm.heroSubtitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.heroSubtitleBn}
              </label>
              <textarea
                rows={2}
                value={settingsForm.heroSubtitleBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroSubtitleBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.heroPhotoUrl}
              </label>
              <input
                type="text"
                value={settingsForm.heroImageUrl}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroImageUrl: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 text-xs text-[#F4E9E9] hover:border-[#D4AF70] cursor-pointer">
                <Upload className="w-4 h-4 text-[#D4AF70]" />
                <span>{copy.fields.uploadHeroPhoto}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleDirectImageUpload(e, 'heroImageUrl')}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#D4AF70]/15">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.welcomeTitle}
              </label>
              <input
                type="text"
                value={settingsForm.welcomeTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, welcomeTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.welcomeTitleBn}
              </label>
              <input
                type="text"
                value={settingsForm.welcomeTitleBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, welcomeTitleBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.fields.welcomeMessage}
              </label>
              <textarea
                rows={2}
                value={settingsForm.welcomeMessage}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, welcomeMessage: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.fields.welcomeMessageBn}
              </label>
              <textarea
                rows={2}
                value={settingsForm.welcomeMessageBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, welcomeMessageBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#D4AF70]/15">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {t.admin.setVisitorPasscodeLabel}
              </label>
              <input
                type="password"
                value={settingsForm.newVisitorPasscode}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, newVisitorPasscode: e.target.value })
                }
                placeholder={
                  story.settings.hasVisitorPasscode
                    ? copy.fields.passcodePlaceholderKeep
                    : copy.fields.passcodePlaceholderNew
                }
                className={inputClass}
              />
            </div>
            <div>
              {story.settings.hasEnvAdminPassword ? (
                <div className="rounded-xl bg-[#24151D]/85 border border-[#D4AF70]/25 px-4 py-3 text-xs text-[#D4AF70]">
                  {t.admin.envAdminActive}
                </div>
              ) : (
                <>
                  <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                    {t.admin.setAdminPasswordLabel}
                  </label>
                  <input
                    type="password"
                    value={settingsForm.newAdminPassword}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, newAdminPassword: e.target.value })
                    }
                    placeholder={copy.fields.adminPassPlaceholder}
                    className={inputClass}
                  />
                </>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 rounded-xl bg-[#D4AF70] text-[#24151D] font-semibold text-sm inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{t.admin.saveSettings}</span>
          </button>
        </form>
      )}

      {/* TAB 2: MEMORIES & CATEGORIES */}
      {tab === 'memories' && (
        <div className="mt-8 space-y-8">
          <div className="glass-wine rounded-2xl p-6">
            <h2 className="font-serif text-2xl text-[#F4E9E9] mb-4">{copy.categoriesHeading}</h2>
            <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder={copy.categoryEnPlaceholder}
                className={inputClass}
              />
              <input
                type="text"
                value={newCategoryBn}
                onChange={(e) => setNewCategoryBn(e.target.value)}
                placeholder={copy.categoryBnPlaceholder}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.addCategory}</span>
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {story.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#24151D] border border-[#D4AF70]/25 text-xs text-[#F4E9E9]"
                >
                  <span>
                    {cat.name}
                    {cat.nameBn ? ` · ${cat.nameBn}` : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete category ${cat.name}`}
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="text-[#E7A6B9] hover:text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add Memory Form */}
          <form onSubmit={handleCreateMemory} className="glass-wine rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.uploadMemoryHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                  {copy.mediaType}
                </label>
                <select
                  value={newMemory.mediaType}
                  onChange={(e) =>
                    setNewMemory({
                      ...newMemory,
                      mediaType: e.target.value === 'video' ? 'video' : 'photo',
                    })
                  }
                  className={inputClass}
                >
                  <option value="photo">{copy.photoOpt}</option>
                  <option value="video">{copy.videoOpt}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                  {copy.dateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={newMemory.memoryDate}
                  onChange={(e) => setNewMemory({ ...newMemory, memoryDate: e.target.value })}
                  className={inputClass}
                />
              </div>
              <CategorySelector
                categories={story.categories}
                value={newMemory.category}
                lang={lang}
                label={copy.categoryLabel}
                disabled={busy}
                onChange={(name, nameBn) =>
                  setNewMemory((prev) => ({
                    ...prev,
                    category: name,
                    categoryBn: nameBn,
                  }))
                }
                onCreateCategory={createCategoryInline}
              />
              <div className="flex items-end">
                <label className="w-full justify-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 text-xs text-[#F4E9E9] hover:border-[#D4AF70] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#D4AF70]" />
                  <span>{copy.uploadPrivateFile}</span>
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    className="sr-only"
                    onChange={handleMemoryFileUpload}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                {copy.mediaUrlLabel}
              </label>
              <input
                type="text"
                required
                value={newMemory.mediaUrl}
                onChange={(e) => setNewMemory({ ...newMemory, mediaUrl: e.target.value })}
                placeholder="https://..."
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                  {copy.titleEn}
                </label>
                <input
                  type="text"
                  required
                  value={newMemory.title}
                  onChange={(e) => setNewMemory({ ...newMemory, title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1">
                  {copy.titleBn}
                </label>
                <input
                  type="text"
                  value={newMemory.titleBn}
                  onChange={(e) => setNewMemory({ ...newMemory, titleBn: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                  {copy.captionEn}
                </label>
                <textarea
                  rows={2}
                  value={newMemory.caption}
                  onChange={(e) => setNewMemory({ ...newMemory, caption: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1">
                  {copy.captionBn}
                </label>
                <textarea
                  rows={2}
                  value={newMemory.captionBn}
                  onChange={(e) => setNewMemory({ ...newMemory, captionBn: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] font-semibold text-sm inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.addMemory}</span>
            </button>
          </form>

          {/* Edit Memory Inline */}
          {editingMemory && (
            <form
              onSubmit={handleSaveEditedMemory}
              className="glass-wine rounded-2xl p-6 space-y-4 border-[#E7A6B9]/40"
            >
              <h3 className="font-serif text-xl text-[#E7A6B9]">
                {copy.editing}: {pickText(editingMemory.title, editingMemory.titleBn, lang)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={editingMemory.title}
                  onChange={(e) => setEditingMemory({ ...editingMemory, title: e.target.value })}
                  placeholder={copy.titleEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingMemory.titleBn}
                  onChange={(e) => setEditingMemory({ ...editingMemory, titleBn: e.target.value })}
                  placeholder={copy.titleBn}
                  className={inputClass}
                />
                <input
                  type="date"
                  value={editingMemory.memoryDate}
                  onChange={(e) =>
                    setEditingMemory({ ...editingMemory, memoryDate: e.target.value })
                  }
                  className={inputClass}
                />
                <CategorySelector
                  categories={story.categories}
                  value={editingMemory.category}
                  lang={lang}
                  disabled={busy}
                  onChange={(name, nameBn) =>
                    setEditingMemory((prev) =>
                      prev
                        ? {
                            ...prev,
                            category: name,
                            categoryBn: nameBn,
                          }
                        : null,
                    )
                  }
                  onCreateCategory={createCategoryInline}
                />
                <textarea
                  rows={2}
                  value={editingMemory.caption}
                  onChange={(e) => setEditingMemory({ ...editingMemory, caption: e.target.value })}
                  placeholder={copy.captionEn}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={editingMemory.captionBn}
                  onChange={(e) =>
                    setEditingMemory({ ...editingMemory, captionBn: e.target.value })
                  }
                  placeholder={copy.captionBn}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold"
                >
                  {copy.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingMemory(null)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF70]/30 text-xs text-[#F4E9E9]"
                >
                  {copy.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {story.memories.map((m) => (
              <div key={m.id} className="glass-wine rounded-2xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#1B0F15]">
                  <SecureImage
                    src={m.mediaUrl}
                    alt={pickText(m.title, m.titleBn, lang)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#D4AF70] tabular-nums">
                      {m.mediaType === 'video' ? copy.videoOpt : copy.photoOpt} ·{' '}
                      {pickText(m.category, m.categoryBn, lang)} ·{' '}
                      {formatDigits(m.memoryDate, lang)}
                    </p>
                    <h3 className="font-serif text-lg text-[#F4E9E9] mt-1">
                      {pickText(m.title, m.titleBn, lang)}
                    </h3>
                    <p className="text-xs text-[#F4E9E9]/70 mt-1 line-clamp-2">
                      {pickText(m.caption, m.captionBn, lang)}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#D4AF70]/15 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingMemory(m)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#F4E9E9] hover:text-[#D4AF70] inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{copy.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemory(m.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#E7A6B9] hover:text-white inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{copy.delete}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TIMELINE */}
      {tab === 'timeline' && (
        <div className="mt-8 space-y-8">
          <form onSubmit={handleCreateTimeline} className="glass-wine rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.timelineHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                value={newTimeline.milestoneType}
                onChange={(e) =>
                  setNewTimeline({
                    ...newTimeline,
                    milestoneType: e.target.value,
                    milestoneTypeBn:
                      MILESTONE_BN_DEFAULTS[e.target.value] || newTimeline.milestoneTypeBn,
                  })
                }
                className={inputClass}
              >
                {Object.keys(MILESTONE_BN_DEFAULTS).map((key) => (
                  <option key={key} value={key}>
                    {lang === 'bn' ? MILESTONE_BN_DEFAULTS[key] : key}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newTimeline.milestoneTypeBn}
                onChange={(e) =>
                  setNewTimeline({ ...newTimeline, milestoneTypeBn: e.target.value })
                }
                placeholder={copy.milestoneTypeBn}
                className={inputClass}
              />
              <input
                type="date"
                required
                value={newTimeline.eventDate}
                onChange={(e) => setNewTimeline({ ...newTimeline, eventDate: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newTimeline.title}
                onChange={(e) => setNewTimeline({ ...newTimeline, title: e.target.value })}
                placeholder={copy.titleEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newTimeline.titleBn}
                onChange={(e) => setNewTimeline({ ...newTimeline, titleBn: e.target.value })}
                placeholder={copy.titleBn}
                className={inputClass}
              />
              <input
                type="text"
                value={newTimeline.location}
                onChange={(e) => setNewTimeline({ ...newTimeline, location: e.target.value })}
                placeholder={copy.locationEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newTimeline.locationBn}
                onChange={(e) => setNewTimeline({ ...newTimeline, locationBn: e.target.value })}
                placeholder={copy.locationBn}
                className={inputClass}
              />
              <textarea
                rows={2}
                required
                value={newTimeline.description}
                onChange={(e) => setNewTimeline({ ...newTimeline, description: e.target.value })}
                placeholder={copy.descEn}
                className={inputClass}
              />
              <textarea
                rows={2}
                value={newTimeline.descriptionBn}
                onChange={(e) => setNewTimeline({ ...newTimeline, descriptionBn: e.target.value })}
                placeholder={copy.descBn}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.addMilestone}</span>
            </button>
          </form>

          {editingTimeline && (
            <form
              onSubmit={handleSaveTimeline}
              className="glass-wine rounded-2xl p-6 space-y-4 border-[#E7A6B9]/40"
            >
              <h3 className="font-serif text-xl text-[#E7A6B9]">
                {copy.editing}: {pickText(editingTimeline.title, editingTimeline.titleBn, lang)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  value={editingTimeline.milestoneType}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, milestoneType: e.target.value })
                  }
                  placeholder={copy.milestoneTypeEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingTimeline.milestoneTypeBn}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, milestoneTypeBn: e.target.value })
                  }
                  placeholder={copy.milestoneTypeBn}
                  className={inputClass}
                />
                <input
                  type="date"
                  value={editingTimeline.eventDate}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, eventDate: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={editingTimeline.title}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, title: e.target.value })
                  }
                  placeholder={copy.titleEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingTimeline.titleBn}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, titleBn: e.target.value })
                  }
                  placeholder={copy.titleBn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingTimeline.location}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, location: e.target.value })
                  }
                  placeholder={copy.locationEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingTimeline.locationBn}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, locationBn: e.target.value })
                  }
                  placeholder={copy.locationBn}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={editingTimeline.description}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, description: e.target.value })
                  }
                  placeholder={copy.descEn}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={editingTimeline.descriptionBn}
                  onChange={(e) =>
                    setEditingTimeline({ ...editingTimeline, descriptionBn: e.target.value })
                  }
                  placeholder={copy.descBn}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold"
                >
                  {copy.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTimeline(null)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF70]/30 text-xs text-[#F4E9E9]"
                >
                  {copy.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {story.timeline.map((ev) => {
              const loc = pickText(ev.location, ev.locationBn, lang);
              return (
                <div
                  key={ev.id}
                  className="glass-wine rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-[#D4AF70] tabular-nums">
                      {pickText(ev.milestoneType, ev.milestoneTypeBn, lang)} ·{' '}
                      {formatDigits(ev.eventDate, lang)} {loc ? `· ${loc}` : ''}
                    </p>
                    <h3 className="font-serif text-xl text-[#F4E9E9]">
                      {pickText(ev.title, ev.titleBn, lang)}
                    </h3>
                    <p className="text-sm text-[#F4E9E9]/75 mt-1">
                      {pickText(ev.description, ev.descriptionBn, lang)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingTimeline(ev)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#F4E9E9] hover:text-[#D4AF70]"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTimeline(ev.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#E7A6B9]"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: LOVE LETTERS */}
      {tab === 'letters' && (
        <div className="mt-8 space-y-8">
          <form onSubmit={handleCreateLetter} className="glass-wine rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.letterHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newLetter.promptLabel}
                onChange={(e) => setNewLetter({ ...newLetter, promptLabel: e.target.value })}
                placeholder={copy.promptEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.promptLabelBn}
                onChange={(e) => setNewLetter({ ...newLetter, promptLabelBn: e.target.value })}
                placeholder={copy.promptBn}
                className={inputClass}
              />
              <input
                type="text"
                required
                value={newLetter.title}
                onChange={(e) => setNewLetter({ ...newLetter, title: e.target.value })}
                placeholder={copy.titleEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.titleBn}
                onChange={(e) => setNewLetter({ ...newLetter, titleBn: e.target.value })}
                placeholder={copy.titleBn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.salutation}
                onChange={(e) => setNewLetter({ ...newLetter, salutation: e.target.value })}
                placeholder={copy.salutationEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.salutationBn}
                onChange={(e) => setNewLetter({ ...newLetter, salutationBn: e.target.value })}
                placeholder={copy.salutationBn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.signature}
                onChange={(e) => setNewLetter({ ...newLetter, signature: e.target.value })}
                placeholder={copy.signatureEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newLetter.signatureBn}
                onChange={(e) => setNewLetter({ ...newLetter, signatureBn: e.target.value })}
                placeholder={copy.signatureBn}
                className={inputClass}
              />
              <textarea
                rows={4}
                required
                value={newLetter.body}
                onChange={(e) => setNewLetter({ ...newLetter, body: e.target.value })}
                placeholder={copy.bodyEn}
                className={inputClass}
              />
              <textarea
                rows={4}
                value={newLetter.bodyBn}
                onChange={(e) => setNewLetter({ ...newLetter, bodyBn: e.target.value })}
                placeholder={copy.bodyBn}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.saveLetter}</span>
            </button>
          </form>

          {editingLetter && (
            <form
              onSubmit={handleSaveLetter}
              className="glass-wine rounded-2xl p-6 space-y-4 border-[#E7A6B9]/40"
            >
              <h3 className="font-serif text-xl text-[#E7A6B9]">
                {copy.editing}: {pickText(editingLetter.title, editingLetter.titleBn, lang)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={editingLetter.promptLabel}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, promptLabel: e.target.value })
                  }
                  placeholder={copy.promptEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.promptLabelBn}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, promptLabelBn: e.target.value })
                  }
                  placeholder={copy.promptBn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.title}
                  onChange={(e) => setEditingLetter({ ...editingLetter, title: e.target.value })}
                  placeholder={copy.titleEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.titleBn}
                  onChange={(e) => setEditingLetter({ ...editingLetter, titleBn: e.target.value })}
                  placeholder={copy.titleBn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.salutation}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, salutation: e.target.value })
                  }
                  placeholder={copy.salutationEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.salutationBn}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, salutationBn: e.target.value })
                  }
                  placeholder={copy.salutationBn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.signature}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, signature: e.target.value })
                  }
                  placeholder={copy.signatureEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingLetter.signatureBn}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, signatureBn: e.target.value })
                  }
                  placeholder={copy.signatureBn}
                  className={inputClass}
                />
                <textarea
                  rows={4}
                  value={editingLetter.body}
                  onChange={(e) => setEditingLetter({ ...editingLetter, body: e.target.value })}
                  placeholder={copy.bodyEn}
                  className={inputClass}
                />
                <textarea
                  rows={4}
                  value={editingLetter.bodyBn}
                  onChange={(e) => setEditingLetter({ ...editingLetter, bodyBn: e.target.value })}
                  placeholder={copy.bodyBn}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold"
                >
                  {copy.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLetter(null)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF70]/30 text-xs text-[#F4E9E9]"
                >
                  {copy.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {story.letters.map((l) => (
              <div key={l.id} className="glass-wine rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#E7A6B9]">
                    {pickText(l.promptLabel, l.promptLabelBn, lang)}
                  </p>
                  <h3 className="font-serif text-xl text-[#F4E9E9] mt-1">
                    {pickText(l.title, l.titleBn, lang)}
                  </h3>
                  <p className="text-sm text-[#F4E9E9]/75 mt-2 line-clamp-3">
                    {pickText(l.body, l.bodyBn, lang)}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#D4AF70]/15 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingLetter(l)}
                    className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#F4E9E9] hover:text-[#D4AF70]"
                  >
                    {copy.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLetter(l.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#E7A6B9]"
                  >
                    {copy.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: MUSIC */}
      {tab === 'music' && (
        <div className="mt-8 space-y-8">
          <form onSubmit={handleCreateSong} className="glass-wine rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.musicHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newSong.title}
                onChange={(e) => setNewSong({ ...newSong, title: e.target.value })}
                placeholder={copy.titleEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newSong.titleBn}
                onChange={(e) => setNewSong({ ...newSong, titleBn: e.target.value })}
                placeholder={copy.titleBn}
                className={inputClass}
              />
              <input
                type="text"
                required
                value={newSong.artist}
                onChange={(e) => setNewSong({ ...newSong, artist: e.target.value })}
                placeholder={copy.artistEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newSong.artistBn}
                onChange={(e) => setNewSong({ ...newSong, artistBn: e.target.value })}
                placeholder={copy.artistBn}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
                  {copy.durationLabel}
                </label>
                <input
                  type="number"
                  min={30}
                  value={newSong.durationSeconds}
                  onChange={(e) =>
                    setNewSong({ ...newSong, durationSeconds: Number(e.target.value) || 180 })
                  }
                  className={inputClass}
                />
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={newSong.coverUrl}
                  onChange={(e) => setNewSong({ ...newSong, coverUrl: e.target.value })}
                  placeholder={copy.coverUrlPlaceholder}
                  className={inputClass}
                />
                <label
                  title={copy.upload}
                  className="shrink-0 inline-flex items-center justify-center p-2.5 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 text-[#D4AF70] hover:border-[#D4AF70] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleSongCoverUpload}
                  />
                </label>
              </div>
              <input
                type="text"
                value={newSong.audioUrl}
                onChange={(e) => setNewSong({ ...newSong, audioUrl: e.target.value })}
                placeholder={copy.audioUrlPlaceholder}
                className={inputClass}
              />
              <label className="w-full justify-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 text-xs text-[#F4E9E9] hover:border-[#D4AF70] cursor-pointer">
                <Upload className="w-4 h-4 text-[#D4AF70]" />
                <span>{copy.uploadAudio}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="sr-only"
                  onChange={handleSongAudioUpload}
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.addSong}</span>
            </button>
          </form>

          {editingSong && (
            <form
              onSubmit={handleSaveSong}
              className="glass-wine rounded-2xl p-6 space-y-4 border-[#E7A6B9]/40"
            >
              <h3 className="font-serif text-xl text-[#E7A6B9]">
                {copy.editing}: {pickText(editingSong.title, editingSong.titleBn, lang)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={editingSong.title}
                  onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })}
                  placeholder={copy.titleEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingSong.titleBn}
                  onChange={(e) => setEditingSong({ ...editingSong, titleBn: e.target.value })}
                  placeholder={copy.titleBn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingSong.artist}
                  onChange={(e) => setEditingSong({ ...editingSong, artist: e.target.value })}
                  placeholder={copy.artistEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingSong.artistBn}
                  onChange={(e) => setEditingSong({ ...editingSong, artistBn: e.target.value })}
                  placeholder={copy.artistBn}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold"
                >
                  {copy.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSong(null)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF70]/30 text-xs text-[#F4E9E9]"
                >
                  {copy.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {story.songs.map((s: SongItem) => (
              <div
                key={s.id}
                className="glass-wine rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                    <SecureImage
                      src={s.coverUrl}
                      alt={pickText(s.title, s.titleBn, lang)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-lg text-[#F4E9E9] truncate">
                      {pickText(s.title, s.titleBn, lang)}
                    </p>
                    <p className="text-xs text-[#F4E9E9]/70 truncate">
                      {pickText(s.artist, s.artistBn, lang)} ·{' '}
                      {s.audioUrl ? copy.customAudio : copy.ambientAudio}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingSong(s)}
                    className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#F4E9E9] hover:text-[#D4AF70]"
                  >
                    {copy.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSong(s.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#E7A6B9]"
                  >
                    {copy.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: SURPRISE & FINAL MESSAGE */}
      {tab === 'surprise' && (
        <form onSubmit={handleSaveSettings} className="mt-8 glass-wine rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.surpriseHeading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.surpriseTitleEn}
              </label>
              <input
                type="text"
                value={settingsForm.surpriseTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, surpriseTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.surpriseTitleBn}
              </label>
              <input
                type="text"
                value={settingsForm.surpriseTitleBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surpriseTitleBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.surprisePhotoUrl}
              </label>
              <input
                type="text"
                value={settingsForm.surprisePhotoUrl}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surprisePhotoUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 text-xs text-[#F4E9E9] cursor-pointer shrink-0">
              <Upload className="w-4 h-4 text-[#D4AF70]" />
              <span>{copy.upload}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleDirectImageUpload(e, 'surprisePhotoUrl')}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.surpriseMsgEn}
              </label>
              <textarea
                rows={3}
                value={settingsForm.surpriseMessage}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surpriseMessage: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.surpriseMsgBn}
              </label>
              <textarea
                rows={3}
                value={settingsForm.surpriseMessageBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surpriseMessageBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5">
                {copy.surpriseWishesEn}
              </label>
              <textarea
                rows={2}
                value={settingsForm.surpriseWishes}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surpriseWishes: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#E7A6B9] mb-1.5">
                {copy.surpriseWishesBn}
              </label>
              <textarea
                rows={2}
                value={settingsForm.surpriseWishesBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, surpriseWishesBn: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-5 border-t border-[#D4AF70]/15 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.finalHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={settingsForm.finalTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, finalTitle: e.target.value })}
                placeholder={copy.finalTitleEn}
                className={inputClass}
              />
              <input
                type="text"
                value={settingsForm.finalTitleBn}
                onChange={(e) => setSettingsForm({ ...settingsForm, finalTitleBn: e.target.value })}
                placeholder={copy.finalTitleBn}
                className={inputClass}
              />
              <textarea
                rows={3}
                value={settingsForm.finalMessage}
                onChange={(e) => setSettingsForm({ ...settingsForm, finalMessage: e.target.value })}
                placeholder={copy.finalMsgEn}
                className={inputClass}
              />
              <textarea
                rows={3}
                value={settingsForm.finalMessageBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, finalMessageBn: e.target.value })
                }
                placeholder={copy.finalMsgBn}
                className={inputClass}
              />
              <input
                type="text"
                value={settingsForm.finalWishes}
                onChange={(e) => setSettingsForm({ ...settingsForm, finalWishes: e.target.value })}
                placeholder={copy.finalWishesEn}
                className={inputClass}
              />
              <input
                type="text"
                value={settingsForm.finalWishesBn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, finalWishesBn: e.target.value })
                }
                placeholder={copy.finalWishesBn}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 rounded-xl bg-[#D4AF70] text-[#24151D] font-semibold text-sm inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{copy.saveSurprise}</span>
          </button>
        </form>
      )}

      {/* TAB 7: OUR FUTURE */}
      {tab === 'future' && (
        <div className="mt-8 space-y-8">
          <form onSubmit={handleCreateFuture} className="glass-wine rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.futureHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                value={newFuture.sectionType}
                onChange={(e) =>
                  setNewFuture({
                    ...newFuture,
                    sectionType: e.target.value as FutureItem['sectionType'],
                  })
                }
                className={inputClass}
              >
                <option value="dream">{t.future.types.dream}</option>
                <option value="place">{t.future.types.place}</option>
                <option value="wishlist">{t.future.types.wishlist}</option>
                <option value="promise">{t.future.types.promise}</option>
              </select>
              <input
                type="text"
                value={newFuture.targetDate}
                onChange={(e) => setNewFuture({ ...newFuture, targetDate: e.target.value })}
                placeholder={copy.targetDateEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newFuture.targetDateBn}
                onChange={(e) => setNewFuture({ ...newFuture, targetDateBn: e.target.value })}
                placeholder={copy.targetDateBn}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newFuture.title}
                onChange={(e) => setNewFuture({ ...newFuture, title: e.target.value })}
                placeholder={copy.titleEn}
                className={inputClass}
              />
              <input
                type="text"
                value={newFuture.titleBn}
                onChange={(e) => setNewFuture({ ...newFuture, titleBn: e.target.value })}
                placeholder={copy.titleBn}
                className={inputClass}
              />
              <textarea
                rows={2}
                value={newFuture.description}
                onChange={(e) => setNewFuture({ ...newFuture, description: e.target.value })}
                placeholder={copy.descEn}
                className={inputClass}
              />
              <textarea
                rows={2}
                value={newFuture.descriptionBn}
                onChange={(e) => setNewFuture({ ...newFuture, descriptionBn: e.target.value })}
                placeholder={copy.descBn}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.addEntry}</span>
            </button>
          </form>

          {editingFuture && (
            <form
              onSubmit={handleSaveFuture}
              className="glass-wine rounded-2xl p-6 space-y-4 border-[#E7A6B9]/40"
            >
              <h3 className="font-serif text-xl text-[#E7A6B9]">
                {copy.editing}: {pickText(editingFuture.title, editingFuture.titleBn, lang)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={editingFuture.sectionType}
                  onChange={(e) =>
                    setEditingFuture({
                      ...editingFuture,
                      sectionType: e.target.value as FutureItem['sectionType'],
                    })
                  }
                  className={inputClass}
                >
                  <option value="dream">{t.future.types.dream}</option>
                  <option value="place">{t.future.types.place}</option>
                  <option value="wishlist">{t.future.types.wishlist}</option>
                  <option value="promise">{t.future.types.promise}</option>
                </select>
                <input
                  type="text"
                  value={editingFuture.targetDate}
                  onChange={(e) =>
                    setEditingFuture({ ...editingFuture, targetDate: e.target.value })
                  }
                  placeholder={copy.targetDateEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingFuture.targetDateBn}
                  onChange={(e) =>
                    setEditingFuture({ ...editingFuture, targetDateBn: e.target.value })
                  }
                  placeholder={copy.targetDateBn}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={editingFuture.title}
                  onChange={(e) => setEditingFuture({ ...editingFuture, title: e.target.value })}
                  placeholder={copy.titleEn}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={editingFuture.titleBn}
                  onChange={(e) => setEditingFuture({ ...editingFuture, titleBn: e.target.value })}
                  placeholder={copy.titleBn}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={editingFuture.description}
                  onChange={(e) =>
                    setEditingFuture({ ...editingFuture, description: e.target.value })
                  }
                  placeholder={copy.descEn}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  value={editingFuture.descriptionBn}
                  onChange={(e) =>
                    setEditingFuture({ ...editingFuture, descriptionBn: e.target.value })
                  }
                  placeholder={copy.descBn}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#D4AF70] text-[#24151D] text-xs font-semibold"
                >
                  {copy.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingFuture(null)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF70]/30 text-xs text-[#F4E9E9]"
                >
                  {copy.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {story.futureItems.map((item) => {
              const target = pickText(item.targetDate, item.targetDateBn, lang);
              return (
                <div
                  key={item.id}
                  className="glass-wine rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-[#D4AF70] uppercase tracking-wider">
                      {t.future.types[item.sectionType]}
                      {target ? ` · ${target}` : ''}
                      {item.isFulfilled ? ` · ${t.future.fulfilled}` : ''}
                    </p>
                    <h3 className="font-serif text-xl text-[#F4E9E9]">
                      {pickText(item.title, item.titleBn, lang)}
                    </h3>
                    <p className="text-sm text-[#F4E9E9]/75 mt-1">
                      {pickText(item.description, item.descriptionBn, lang)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.sectionType === 'wishlist' && (
                      <button
                        type="button"
                        onClick={() => handleToggleFulfilled(item)}
                        className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#D4AF70]"
                      >
                        {item.isFulfilled ? copy.markUpcoming : copy.markFulfilled}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingFuture(item)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#F4E9E9]"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFuture(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#24151D] text-xs text-[#E7A6B9]"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 8: ACCESS & MEMBERS */}
      {tab === 'members' && (
        <div className="mt-8 space-y-8">
          <form onSubmit={handleSaveQuickPasscode} className="glass-wine rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl text-[#F4E9E9]">
                  {t.admin.setVisitorPasscodeLabel}
                </h2>
                <p className="text-sm text-[#F4E9E9]/75 mt-1">
                  {lang === 'bn'
                    ? 'এখান থেকে সেভ করা পাসকোড সরাসরি Firestore-এ সংরক্ষিত হবে এবং ভিজিটররা সাথে সাথে প্রবেশদ্বারে ব্যবহার করতে পারবে।'
                    : 'Passcodes saved here are stored securely in Firebase Firestore and work immediately at the private entrance.'}
                </p>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-[#24151D] border border-[#D4AF70]/35 text-[#D4AF70] self-start">
                {story.settings.hasVisitorPasscode
                  ? lang === 'bn'
                    ? 'Firestore-এ সক্রিয়'
                    : 'Active in Firestore'
                  : lang === 'bn'
                    ? 'সেট করা হয়নি'
                    : 'Not set yet'}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="password"
                value={quickPasscode}
                onChange={(e) => setQuickPasscode(e.target.value)}
                placeholder={
                  story.settings.hasVisitorPasscode
                    ? copy.fields.passcodePlaceholderKeep
                    : copy.fields.passcodePlaceholderNew
                }
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy || !quickPasscode.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 hover:brightness-105 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{t.admin.saveSettings}</span>
              </button>
            </div>
          </form>

          <div className="glass-wine rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-serif text-2xl text-[#F4E9E9]">{copy.membersHeading}</h2>
              <p className="text-sm text-[#F4E9E9]/75 mt-1">{copy.membersDesc}</p>
            </div>
            {members.length === 0 ? (
              <p className="text-sm text-[#F4E9E9]/70">{copy.membersEmpty}</p>
            ) : (
              <div className="space-y-3">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#24151D]/85 border border-[#D4AF70]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F4E9E9]">
                        {m.displayName || m.email}
                      </p>
                      <p className="text-xs text-[#F4E9E9]/65">
                        {m.email} · {copy.roleLabel}{' '}
                        <strong className="text-[#D4AF70]">{m.role}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleRole(m)}
                      className="px-4 py-2 rounded-lg border border-[#D4AF70]/40 text-xs text-[#F4E9E9] hover:bg-[#3B202D] self-start sm:self-auto"
                    >
                      {m.role === 'admin' ? copy.setVisitor : copy.promoteAdmin}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
