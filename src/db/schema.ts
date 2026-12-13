import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('visitor'), // 'admin' | 'visitor'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  siteTitle: text('site_title').notNull().default('Our Love Story'),
  siteTitleBn: text('site_title_bn').notNull().default('আমাদের ভালোবাসার গল্প'),
  tagline: text('tagline').notNull().default('Every Moment With You Is Special'),
  taglineBn: text('tagline_bn').notNull().default('তোমার সাথে প্রতিটি মুহূর্তই বিশেষ'),
  partnerOneName: text('partner_one_name').notNull().default(''),
  partnerOneNameBn: text('partner_one_name_bn').notNull().default(''),
  partnerTwoName: text('partner_two_name').notNull().default(''),
  partnerTwoNameBn: text('partner_two_name_bn').notNull().default(''),
  relationshipStartDate: text('relationship_start_date').notNull().default(''),
  anniversaryDate: text('anniversary_date').notNull().default(''),
  heroImageUrl: text('hero_image_url').notNull().default(''),
  heroSubtitle: text('hero_subtitle').notNull().default(''),
  heroSubtitleBn: text('hero_subtitle_bn').notNull().default(''),
  welcomeTitle: text('welcome_title').notNull().default('Welcome to Our Private Sanctuary'),
  welcomeTitleBn: text('welcome_title_bn').notNull().default('আমাদের নিভৃত ভুবনে স্বাগতম'),
  welcomeMessage: text('welcome_message').notNull().default('Enter your private invitation passcode or sign in with Google to open Our Love Story.'),
  welcomeMessageBn: text('welcome_message_bn').notNull().default('আমাদের একান্ত ভালোবাসার ভুবনে প্রবেশ করতে তোমার ব্যক্তিগত পাসকোড দাও অথবা গুগল দিয়ে সাইন ইন করো।'),
  surpriseTitle: text('surprise_title').notNull().default(''),
  surpriseTitleBn: text('surprise_title_bn').notNull().default(''),
  surpriseMessage: text('surprise_message').notNull().default(''),
  surpriseMessageBn: text('surprise_message_bn').notNull().default(''),
  surprisePhotoUrl: text('surprise_photo_url').notNull().default(''),
  surpriseWishes: text('surprise_wishes').notNull().default(''),
  surpriseWishesBn: text('surprise_wishes_bn').notNull().default(''),
  finalTitle: text('final_title').notNull().default(''),
  finalTitleBn: text('final_title_bn').notNull().default(''),
  finalMessage: text('final_message').notNull().default(''),
  finalMessageBn: text('final_message_bn').notNull().default(''),
  finalWishes: text('final_wishes').notNull().default(''),
  finalWishesBn: text('final_wishes_bn').notNull().default(''),
  visitorPasscodeHash: text('visitor_passcode_hash').notNull().default(''),
  adminPasswordHash: text('admin_password_hash').notNull().default(''),
  isDemoContent: boolean('is_demo_content').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const memoryCategories = pgTable('memory_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  nameBn: text('name_bn').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const memories = pgTable('memories', {
  id: serial('id').primaryKey(),
  mediaType: text('media_type').notNull().default('photo'), // 'photo' | 'video'
  title: text('title').notNull(),
  titleBn: text('title_bn').notNull().default(''),
  caption: text('caption').notNull().default(''),
  captionBn: text('caption_bn').notNull().default(''),
  memoryDate: text('memory_date').notNull(),
  category: text('category').notNull().default('Memories'),
  categoryBn: text('category_bn').notNull().default(''),
  mediaUrl: text('media_url').notNull(),
  storageFilename: text('storage_filename').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const timelineEvents = pgTable('timeline_events', {
  id: serial('id').primaryKey(),
  milestoneType: text('milestone_type').notNull().default('Special Moment'),
  milestoneTypeBn: text('milestone_type_bn').notNull().default(''),
  title: text('title').notNull(),
  titleBn: text('title_bn').notNull().default(''),
  eventDate: text('event_date').notNull(),
  description: text('description').notNull(),
  descriptionBn: text('description_bn').notNull().default(''),
  location: text('location').notNull().default(''),
  locationBn: text('location_bn').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loveLetters = pgTable('love_letters', {
  id: serial('id').primaryKey(),
  promptLabel: text('prompt_label').notNull(),
  promptLabelBn: text('prompt_label_bn').notNull().default(''),
  title: text('title').notNull(),
  titleBn: text('title_bn').notNull().default(''),
  salutation: text('salutation').notNull().default('My Dearest,'),
  salutationBn: text('salutation_bn').notNull().default('প্রিয়তম,'),
  body: text('body').notNull(),
  bodyBn: text('body_bn').notNull().default(''),
  signature: text('signature').notNull().default('Forever Yours'),
  signatureBn: text('signature_bn').notNull().default('চিরকাল তোমারই'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const songs = pgTable('songs', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  titleBn: text('title_bn').notNull().default(''),
  artist: text('artist').notNull(),
  artistBn: text('artist_bn').notNull().default(''),
  coverUrl: text('cover_url').notNull().default(''),
  audioUrl: text('audio_url').notNull().default(''),
  storageFilename: text('storage_filename').notNull().default(''),
  durationSeconds: integer('duration_seconds').notNull().default(195),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const futureItems = pgTable('future_items', {
  id: serial('id').primaryKey(),
  sectionType: text('section_type').notNull().default('dream'), // 'dream' | 'place' | 'wishlist' | 'promise'
  title: text('title').notNull(),
  titleBn: text('title_bn').notNull().default(''),
  description: text('description').notNull().default(''),
  descriptionBn: text('description_bn').notNull().default(''),
  targetDate: text('target_date').notNull().default(''),
  targetDateBn: text('target_date_bn').notNull().default(''),
  isFulfilled: boolean('is_fulfilled').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const privateMediaFiles = pgTable('private_media_files', {
  id: serial('id').primaryKey(),
  filename: text('filename').notNull().unique(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  uploadedByUid: text('uploaded_by_uid').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
