import type { Language } from '../types/story.ts';

export function pickText(en: string | undefined, bn: string | undefined, lang: Language): string {
  if (lang === 'bn') {
    return bn?.trim() || en?.trim() || '';
  }
  return en?.trim() || bn?.trim() || '';
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatDigits(value: string | number, lang: Language): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatReadableDate(iso: string, lang: Language): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return formatDigits(iso, lang);
  return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export const UI_COPY = {
  en: {
    nav: {
      memories: 'Memories',
      timeline: 'Timeline',
      letters: 'Letters',
      music: 'Music',
      future: 'Future',
      signOut: 'Sign Out',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    entrance: {
      badge: 'Private Sanctuary',
      preparing: 'Preparing your sanctuary...',
      passcodeTab: 'Private Passcode',
      googleTab: 'Google Sign-In',
      enterPasscodeLabel: 'Enter Your Private Passcode',
      setupPasscodeLabel: 'Set Initial Private Passcode (First-Run Setup)',
      enterPlaceholder: 'Enter secret phrase',
      setupPlaceholder: 'Choose a secret phrase (4+ chars)',
      unlockBtn: 'Unlock Our Story',
      savePasscodeBtn: 'Save Passcode & Enter',
      unlocking: 'Unlocking...',
      forgotPasscode: 'Forgot or need to reset the passcode?',
      forgotHelp:
        'Passcodes are verified on the server and never stored in plain text. Your partner can reset the guest passcode anytime from the Admin Studio.',
      firstRunHint:
        'No passcode has been configured yet. Create one now to enter as a guest, or sign in with Google.',
      noPasscodeYet:
        'No guest passcode is active yet. Sign in with Google or ask the site owner to set a passcode.',
      googleNote:
        'Sign in with any Google account to enter Our Love Story immediately.',
      googleBtn: 'Continue with Google',
      signingIn: 'Signing in...',
      notice: 'Notice:',
      emptyPasscodeErr: 'Please enter your private passcode.',
      reachErr: 'Unable to reach the entrance gate right now. Please try again.',
      popupClosedErr: 'Sign-in window was closed before completing.',
      popupBlockedErr: 'Pop-up window was blocked by your browser. Please allow pop-ups or use your private passcode.',
      unauthorizedDomainErr: 'This domain is not authorized in Firebase Console. Please add this domain to Authorized Domains in Firebase Console (Authentication -> Settings -> Authorized domains), or use your Private Passcode.',
      googleFailErr: 'Google sign-in could not be completed. Please try again.',
    },
    hero: {
      sanctuaryLabel: 'Our Private Sanctuary',
      exploreCta: 'Explore Our Memories',
      readLetters: 'Read Love Letters',
      est: 'Est.',
      portraitEmptyTitle: 'Your Featured Portrait',
      portraitEmptyBody:
        'Add your favorite couple photograph from the Admin Studio (triple-tap the footer signature).',
    },
    counter: {
      kicker: 'Time Together',
      title: 'Our Love Counter',
      started: 'Started',
      anniversary: 'Anniversary',
      happyToday: 'Happy Anniversary Today',
      daysUntil: (days: string) => `${days} days until next celebration`,
      emptyTitle: 'Set Your Milestone Dates',
      emptyBody:
        'Add your relationship start date and anniversary date in the Admin Studio (triple-tap the footer signature) to start the live counter.',
      units: {
        years: 'Years',
        months: 'Months',
        days: 'Days',
        hours: 'Hours',
        minutes: 'Minutes',
        seconds: 'Seconds',
      },
    },
    gallery: {
      kicker: 'Captured Frames',
      title: 'Our Memories Gallery',
      all: 'All',
      emptyTitle: 'No photographs yet',
      emptyBody:
        'Upload your treasured photographs from the Admin Studio (triple-tap the footer signature) to begin your gallery.',
      motionKicker: 'Motion Keepsakes',
      videoTitle: 'Video Memories',
      videoEmptyTitle: 'No video memories yet',
      videoEmpty:
        'Upload MP4 or WebM video keepsakes from the Admin Studio (triple-tap the footer signature).',
      videoPreviewNote:
        'Image preview · Upload an MP4 or WebM video in the Admin Studio to play full motion reels.',
    },
    timeline: {
      kicker: 'Every Chapter',
      title: 'Our Journey Timeline',
      subtitle: 'From our very first hello to the milestones still unfolding ahead of us.',
      emptyTitle: 'Your timeline awaits its first chapter',
      empty:
        'Record your first milestone from the Admin Studio (triple-tap the footer signature) to weave your story.',
    },
    letters: {
      kicker: 'Sealed Words',
      title: 'Open When Love Letters',
      subtitle: 'Break the wax seal on any envelope whenever your heart calls for a quiet reminder.',
      emptyTitle: 'No love letters sealed yet',
      empty:
        'Write heartfelt Open When letters from the Admin Studio (triple-tap the footer signature) to seal your first envelope.',
      tapToOpen: 'Tap to open envelope',
    },
    music: {
      kicker: 'Our Soundtrack',
      title: 'Songs That Feel Like Us',
      nowPlaying: 'Now Playing',
      paused: 'Paused · Ready When You Are',
      emptyTitle: 'Your Soundtrack Awaits',
      emptyBody:
        'Add meaningful songs or upload audio tracks from the Admin Studio (triple-tap the footer signature) to build your private playlist.',
      audioPreparing: 'Audio stream is still preparing. Please try again in a moment.',
      audioError: 'Could not play this audio source. Please verify the file in Admin Studio.',
    },
    surprise: {
      kicker: 'Waiting Inside',
      title: 'A Special Surprise',
      subtitle: 'Untie the ribbon when you are ready to reveal your anniversary keepsake.',
      openGift: 'Open Your Gift',
      keepsakeKicker: 'Anniversary Keepsake',
      wrapAgain: 'Wrap Keepsake Again',
      emptyTitle: 'A Keepsake Box Waiting for Your Touch',
      emptyBody:
        'Add a surprise title, heartfelt reveal message, and keepsake photo in the Admin Studio (triple-tap the footer signature).',
    },
    future: {
      kicker: 'Chapters Ahead',
      title: 'Our Future Together',
      tabs: {
        all: 'All Chapters',
        dream: 'Future Dreams',
        place: 'Places to Visit',
        wishlist: 'Our Wish List',
        promise: 'Promises',
      },
      types: {
        dream: 'Future Dream',
        place: 'Destination',
        wishlist: 'Wish List',
        promise: 'Promise',
      },
      fulfilled: 'Fulfilled',
      upcoming: 'Upcoming',
      emptyTitle: 'Blank pages for tomorrow',
      empty:
        'Add dreams, destinations, wishes, and promises from the Admin Studio (triple-tap the footer signature).',
    },
    final: {
      signature: 'Made with ♥ for Our Love Story',
      memories: 'Memories',
      letters: 'Letters',
      signOut: 'Sign Out',
      emptyTitle: 'Written for Forever',
      emptyMessage:
        'Personalize this closing dedication and signature wish anytime from the Admin Studio (triple-tap the footer signature below).',
    },
    adminGate: {
      kicker: 'Private Studio Access',
      title: 'Admin Verification',
      subtitle:
        'Enter the dedicated Admin password configured on the server to open the content studio.',
      setupSubtitle:
        'No ADMIN_PASSWORD secret is configured yet. Create your private Admin password now to lock and enter the studio.',
      passwordLabel: 'Admin Password',
      setupLabel: 'Create Admin Password (6+ characters)',
      placeholder: 'Enter admin password',
      unlockBtn: 'Enter Admin Studio',
      claimBtn: 'Save Password & Enter Studio',
      verifying: 'Verifying...',
      cancel: 'Cancel',
      envNote:
        'Protected by server-side ADMIN_PASSWORD verification. Never shared in browser storage.',
    },
    admin: {
      studioKicker: 'Private Admin Studio',
      title: 'Manage Our Love Story',
      returnBtn: 'Return to Live Site',
      tabs: {
        settings: 'Settings & Dates',
        memories: 'Photos & Videos',
        timeline: 'Timeline',
        letters: 'Love Letters',
        music: 'Music',
        surprise: 'Surprise & Final',
        future: 'Our Future',
        members: 'Access & Members',
      },
      saveSettings: 'Save Settings',
      adminStudio: 'Admin Studio',
      envAdminActive:
        'ADMIN_PASSWORD environment secret is active and enforced on the server.',
      setAdminPasswordLabel: 'Update Claimed Admin Password (optional)',
      setVisitorPasscodeLabel: 'Set or Reset Private Guest Passcode (optional)',
      enLabel: 'English',
      bnLabel: 'Bengali (বাংলা)',
    },
  },
  bn: {
    nav: {
      memories: 'স্মৃতি',
      timeline: 'পথচলা',
      letters: 'চিঠি',
      music: 'সুর',
      future: 'আগামী',
      signOut: 'প্রস্থান',
      openMenu: 'মেনু খুলুন',
      closeMenu: 'মেনু বন্ধ করুন',
    },
    entrance: {
      badge: 'একান্ত নিভৃত ভুবন',
      preparing: 'আমাদের ভুবন প্রস্তুত হচ্ছে...',
      passcodeTab: 'ব্যক্তিগত পাসকোড',
      googleTab: 'গুগল সাইন-ইন',
      enterPasscodeLabel: 'তোমার ব্যক্তিগত পাসকোড লেখো',
      setupPasscodeLabel: 'প্রাথমিক পাসকোড নির্ধারণ করো (প্রথমবার)',
      enterPlaceholder: 'গোপন পাসকোড দাও',
      setupPlaceholder: 'কমপক্ষে ৪ অক্ষরের গোপন কোড লেখো',
      unlockBtn: 'আমাদের গল্পে প্রবেশ করো',
      savePasscodeBtn: 'পাসকোড সংরক্ষণ করে প্রবেশ করো',
      unlocking: 'খোলা হচ্ছে...',
      forgotPasscode: 'পাসকোড ভুলে গেছ বা পরিবর্তন করতে চাও?',
      forgotHelp:
        'পাসকোডগুলো সার্ভারে নিরাপদভাবে যাচাই করা হয়। সাইটের মালিক অ্যাডমিন স্টুডিও থেকে যেকোনো সময় অতিথি পাসকোড রিসেট করতে পারবেন।',
      firstRunHint:
        'এখনও কোনো পাসকোড নির্ধারণ করা হয়নি। অতিথি হিসেবে প্রবেশের জন্য একটি পাসকোড তৈরি করো, অথবা গুগল দিয়ে সাইন ইন করো।',
      noPasscodeYet:
        'এখনও কোনো অতিথি পাসকোড সক্রিয় নেই। গুগল দিয়ে সাইন ইন করো অথবা সাইটের মালিককে পাসকোড সেট করতে বলো।',
      googleNote:
        'আমাদের ভালোবাসার গল্পে সরাসরি প্রবেশ করতে তোমার যেকোনো গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করো।',
      googleBtn: 'গুগল দিয়ে প্রবেশ করো',
      signingIn: 'প্রবেশ করা হচ্ছে...',
      notice: 'বার্তা:',
      emptyPasscodeErr: 'অনুগ্রহ করে তোমার ব্যক্তিগত পাসকোড লেখো।',
      reachErr: 'এই মুহূর্তে প্রবেশদ্বারে সংযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।',
      popupClosedErr: 'সাইন-ইন সম্পূর্ণ হওয়ার আগেই উইন্ডোটি বন্ধ করা হয়েছে।',
      popupBlockedErr: 'ব্রাউজার থেকে পপ-আপ উইন্ডোটি আটকে দেওয়া হয়েছে। অনুগ্রহ করে পপ-আপ অনুমতি দিন অথবা পাসকোড ব্যবহার করুন।',
      unauthorizedDomainErr: 'এই ডোমেইনটি ফায়ারবেস কনসোলে অনুমোদিত নয়। ফায়ারবেস কনসোলে (Authentication -> Settings -> Authorized domains) ডোমেইনটি যুক্ত করুন অথবা প্রাইভেট পাসকোড ব্যবহার করুন।',
      googleFailErr: 'গুগল সাইন-ইন সম্পন্ন করা যায়নি। আবার চেষ্টা করো।',
    },
    hero: {
      sanctuaryLabel: 'আমাদের নিভৃত ভালোবাসার ভুবন',
      exploreCta: 'আমাদের স্মৃতি ঘুরে দেখো',
      readLetters: 'ভালোবাসার চিঠি পড়ো',
      est: 'শুরু',
      portraitEmptyTitle: 'তোমাদের প্রচ্ছদ ছবি',
      portraitEmptyBody:
        'ফুটারের নিচের লেখায় তিনবার স্পর্শ করে অ্যাডমিন স্টুডিও থেকে তোমাদের প্রিয় ছবি যোগ করো।',
    },
    counter: {
      kicker: 'একসাথে কাটানো প্রহর',
      title: 'আমাদের ভালোবাসার প্রহর',
      started: 'যাত্রা শুরু',
      anniversary: 'বার্ষিকী',
      happyToday: 'আজ আমাদের শুভ বার্ষিকী',
      daysUntil: (days: string) => `পরবর্তী উদযাপনে আর ${days} দিন বাকি`,
      emptyTitle: 'তোমাদের বিশেষ তারিখগুলো যোগ করো',
      emptyBody:
        'লাইভ কাউন্টার চালু করতে অ্যাডমিন স্টুডিও থেকে সম্পর্ক শুরুর দিন ও বার্ষিকীর তারিখ নির্ধারণ করো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করে খোলো)।',
      units: {
        years: 'বছর',
        months: 'মাস',
        days: 'দিন',
        hours: 'ঘণ্টা',
        minutes: 'মিনিট',
        seconds: 'সেকেন্ড',
      },
    },
    gallery: {
      kicker: 'ফ্রেমে বাঁধা মুহূর্ত',
      title: 'আমাদের স্মৃতির গ্যালারি',
      all: 'সবগুলো',
      emptyTitle: 'এখনও কোনো ছবি যোগ করা হয়নি',
      emptyBody:
        'গ্যালারি সাজাতে অ্যাডমিন স্টুডিও থেকে তোমাদের প্রিয় ছবিগুলো আপলোড করো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করে খোলো)।',
      motionKicker: 'চলমান স্মৃতি',
      videoTitle: 'ভিডিও স্মৃতিকথা',
      videoEmptyTitle: 'এখনও কোনো ভিডিও স্মৃতি নেই',
      videoEmpty:
        'অ্যাডমিন স্টুডিও থেকে তোমাদের MP4 বা WebM ভিডিও স্মৃতিগুলো যোগ করো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করে খোলো)।',
      videoPreviewNote:
        'স্থিরচিত্র প্রিভিউ · পূর্ণ ভিডিও চালাতে অ্যাডমিন স্টুডিও থেকে MP4 বা WebM ভিডিও আপলোড করো।',
    },
    timeline: {
      kicker: 'প্রতিটি অধ্যায়',
      title: 'আমাদের পথচলার দিনলিপি',
      subtitle: 'প্রথম দেখার সেই মুহূর্ত থেকে সামনে অপেক্ষমাণ অনাগত দিনগুলো।',
      emptyTitle: 'তোমাদের দিনলিপি প্রথম অধ্যায়ের অপেক্ষায়',
      empty:
        'গল্পের প্রথম মাইলফলক লিখতে অ্যাডমিন স্টুডিও খোলো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করো)।',
    },
    letters: {
      kicker: 'সিলমোহর করা কথা',
      title: 'মনের গহীনে রাখা চিঠি',
      subtitle: 'মন যখন একটু নীরব সান্ত্বনা চাইবে, তখনই খামের সিল ভেঙে পড়ে নিও।',
      emptyTitle: 'এখনও কোনো ভালোবাসার চিঠি লেখা হয়নি',
      empty:
        'প্রথম চিঠি খামে ভরে রাখতে অ্যাডমিন স্টুডিও থেকে মনের কথাগুলো লিখে রাখো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করো)।',
      tapToOpen: 'খাম খুলতে স্পর্শ করো',
    },
    music: {
      kicker: 'আমাদের সুরের ভুবন',
      title: 'যে গানগুলোতে আমাদের ছায়া',
      nowPlaying: 'এখন বাজছে',
      paused: 'বিরতি · তোমার ইশারায় বাজবে',
      emptyTitle: 'তোমাদের সুরের ভুবন অপেক্ষায়',
      emptyBody:
        'নিজস্ব প্লেলিস্ট তৈরি করতে অ্যাডমিন স্টুডিও থেকে প্রিয় গান বা অডিও যোগ করো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করো)।',
      audioPreparing: 'সুরটি প্রস্তুত হচ্ছে, একটু পরে আবার চেষ্টা করো।',
      audioError: 'এই অডিও ফাইলটি চালানো যাচ্ছে না। অ্যাডমিন স্টুডিওতে ফাইলটি যাচাই করো।',
    },
    surprise: {
      kicker: 'ভেতরে লুকানো উপহার',
      title: 'একটি বিশেষ চমক',
      subtitle: 'প্রস্তুত হলেই ফিতার গিঁট খুলে দেখে নাও তোমার বার্ষিকীর উপহার।',
      openGift: 'উপহারটি খোলো',
      keepsakeKicker: 'বার্ষিকীর স্মারক',
      wrapAgain: 'আবার যত্নে বেঁধে রাখো',
      emptyTitle: 'চমকের বাক্সটি তোমাদের স্পর্শের অপেক্ষায়',
      emptyBody:
        'চমকের শিরোনাম, ভালোবাসার বার্তা ও ছবি যোগ করতে অ্যাডমিন স্টুডিও খোলো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করো)।',
    },
    future: {
      kicker: 'আগামীর অধ্যায়',
      title: 'আমাদের আগামী দিনগুলো',
      tabs: {
        all: 'সবগুলো',
        dream: 'আগামীর স্বপ্ন',
        place: 'ঘুরে দেখার জায়গা',
        wishlist: 'ইচ্ছের তালিকা',
        promise: 'আমাদের অঙ্গীকার',
      },
      types: {
        dream: 'আগামীর স্বপ্ন',
        place: 'ভ্রমণের ঠিকানা',
        wishlist: 'ইচ্ছের তালিকা',
        promise: 'অঙ্গীকার',
      },
      fulfilled: 'পূর্ণ হয়েছে',
      upcoming: 'অপেক্ষায়',
      emptyTitle: 'আগামীর পাতাগুলো অপেক্ষায়',
      empty:
        'আগামীর স্বপ্ন, ভ্রমণ, ইচ্ছে আর অঙ্গীকার যোগ করতে অ্যাডমিন স্টুডিও খোলো (ফুটারের নিচের লেখায় তিনবার স্পর্শ করো)।',
    },
    final: {
      signature: 'আমাদের ভালোবাসার গল্পের জন্য ♥ দিয়ে গড়া',
      memories: 'স্মৃতি',
      letters: 'চিঠি',
      signOut: 'প্রস্থান',
      emptyTitle: 'চিরন্তন ভালোবাসার প্রতিশ্রুতি',
      emptyMessage:
        'এই সমাপনী বার্তাটি সাজাতে নিচের স্বাক্ষরে তিনবার স্পর্শ করে অ্যাডমিন স্টুডিও খোলো।',
    },
    adminGate: {
      kicker: 'নিভৃত স্টুডিও প্রবেশ',
      title: 'অ্যাডমিন যাচাইকরণ',
      subtitle: 'কনটেন্ট স্টুডিও খুলতে সার্ভার-নির্ধারিত অ্যাডমিন পাসওয়ার্ড দাও।',
      setupSubtitle:
        'এখনও কোনো ADMIN_PASSWORD সেট করা হয়নি। স্টুডিও সুরক্ষিত করতে একটি অ্যাডমিন পাসওয়ার্ড তৈরি করো।',
      passwordLabel: 'অ্যাডমিন পাসওয়ার্ড',
      setupLabel: 'অ্যাডমিন পাসওয়ার্ড তৈরি করো (৬+ অক্ষর)',
      placeholder: 'অ্যাডমিন পাসওয়ার্ড লেখো',
      unlockBtn: 'অ্যাডমিন স্টুডিও খোলো',
      claimBtn: 'পাসওয়ার্ড সেট করে প্রবেশ করো',
      verifying: 'যাচাই করা হচ্ছে...',
      cancel: 'বাতিল',
      envNote:
        'সার্ভার-সাইড ADMIN_PASSWORD দ্বারা সুরক্ষিত। পাসওয়ার্ড কখনো ব্রাউজারে সংরক্ষণ করা হয় না।',
    },
    admin: {
      studioKicker: 'নিভৃত অ্যাডমিন স্টুডিও',
      title: 'আমাদের ভালোবাসার গল্প পরিচালনা',
      returnBtn: 'মূল ওয়েবসাইটে ফিরে যাও',
      tabs: {
        settings: 'সেটিংস ও তারিখ',
        memories: 'ছবি ও ভিডিও',
        timeline: 'দিনলিপি',
        letters: 'ভালোবাসার চিঠি',
        music: 'গান ও সুর',
        surprise: 'চমক ও সমাপনী',
        future: 'আগামীর পরিকল্পনা',
        members: 'সদস্য ও প্রবেশাধিকার',
      },
      saveSettings: 'সেটিংস সংরক্ষণ করো',
      adminStudio: 'অ্যাডমিন স্টুডিও',
      envAdminActive:
        'সার্ভারে ADMIN_PASSWORD এনভায়রনমেন্ট সিক্রেট সক্রিয় ও কার্যকর আছে।',
      setAdminPasswordLabel: 'অ্যাডমিন পাসওয়ার্ড পরিবর্তন করো (ঐচ্ছিক)',
      setVisitorPasscodeLabel: 'অতিথি পাসকোড সেট বা রিসেট করো (ঐচ্ছিক)',
      enLabel: 'ইংরেজি (English)',
      bnLabel: 'বাংলা (Bengali)',
    },
  },
} as const;
