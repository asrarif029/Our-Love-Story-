import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  hashPasscode,
  isSafeMediaUrl,
  signAdminToken,
  signVisitorToken,
  verifyPasscode,
} from './src/lib/passcode.ts';
import {
  createCategory,
  createFutureItem,
  createLoveLetter,
  createMemory,
  createSong,
  createTimelineEvent,
  deleteCategory,
  deleteFutureItem,
  deleteLoveLetter,
  deleteMemory,
  deleteSong,
  deleteTimelineEvent,
  getEntranceInfo,
  getFullStoryPayload,
  getPrivateMediaMetadata,
  getRawSettings,
  listUsers,
  recordPrivateMediaFile,
  updateFutureItem,
  updateLoveLetter,
  updateMemory,
  updateSiteSettings,
  updateSong,
  updateTimelineEvent,
  updateUserRole,
} from './src/db/repository.ts';

dotenv.config();

const PORT = Number(process.env['PORT']) || 3000;
const MEDIA_DIR = path.resolve(process.cwd(), 'private-media');
fs.mkdirSync(MEDIA_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, MEDIA_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = MIME_TO_EXT[file.mimetype] || '.bin';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload JPG, PNG, WebP, GIF, MP4, WebM, MP3, WAV, or OGG.'));
    }
  },
});

function timingSafeComparePlain(input: string, target: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(target, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Public entrance metadata only (no private memories or password hashes exposed)
  app.get('/api/entrance', async (_req, res) => {
    try {
      const info = await getEntranceInfo();
      res.json(info);
    } catch (error) {
      console.error('GET /api/entrance error:', error);
      res.status(500).json({ error: 'Unable to load entrance details.' });
    }
  });

  // Passcode login for private visitor/couple entrance
  app.post('/api/auth/passcode-login', async (req, res) => {
    try {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (!passcode) {
        res.status(400).json({ error: 'Please enter the private passcode.' });
        return;
      }

      const envPasscode = process.env['VISITOR_PASSCODE']?.trim();
      if (envPasscode) {
        if (!timingSafeComparePlain(passcode, envPasscode)) {
          res.status(401).json({ error: 'That passcode did not match our secret phrase. Please try again.' });
          return;
        }
        res.json({
          token: signVisitorToken(),
          user: {
            uid: 'private-guest',
            email: 'guest@ourlovestory.private',
            displayName: 'Invited Guest',
            role: 'visitor',
            authType: 'passcode',
          },
        });
        return;
      }

      const settings = await getRawSettings();
      if (!settings.visitorPasscodeHash) {
        res.status(403).json({
          error: 'No private passcode has been set yet. Sign in with Google or set one up.',
        });
        return;
      }

      if (!verifyPasscode(passcode, settings.visitorPasscodeHash)) {
        res.status(401).json({ error: 'That passcode did not match our secret phrase. Please try again.' });
        return;
      }

      res.json({
        token: signVisitorToken(),
        user: {
          uid: 'private-guest',
          email: 'guest@ourlovestory.private',
          displayName: 'Invited Guest',
          role: 'visitor',
          authType: 'passcode',
        },
      });
    } catch (error) {
      console.error('POST /api/auth/passcode-login error:', error);
      res.status(500).json({ error: 'Authentication service is temporarily unavailable.' });
    }
  });

  // First-run private visitor passcode setup (locks automatically once passcode or admin exists)
  app.post('/api/auth/bootstrap-passcode', async (req, res) => {
    try {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (passcode.length < 4 || passcode.length > 64) {
        res.status(400).json({ error: 'Choose a private passcode between 4 and 64 characters.' });
        return;
      }
      const info = await getEntranceInfo();
      if (info.hasVisitorPasscode || info.hasAdminAccount) {
        res.status(403).json({ error: 'Initial passcode setup is already locked.' });
        return;
      }
      const hashed = hashPasscode(passcode);
      await updateSiteSettings({ visitorPasscodeHash: hashed });
      res.json({
        token: signVisitorToken(),
        user: {
          uid: 'private-guest',
          email: 'guest@ourlovestory.private',
          displayName: 'Invited Guest',
          role: 'visitor',
          authType: 'passcode',
        },
      });
    } catch (error) {
      console.error('POST /api/auth/bootstrap-passcode error:', error);
      res.status(500).json({ error: 'Unable to save initial passcode.' });
    }
  });

  // Dedicated server-side Admin Password verification (for hidden 3-tap Admin entrance)
  app.post('/api/auth/admin-login', async (req, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (!password) {
        res.status(400).json({ error: 'Please enter the Admin password.' });
        return;
      }

      const envAdminPass = process.env['ADMIN_PASSWORD']?.trim();
      if (envAdminPass) {
        if (!timingSafeComparePlain(password, envAdminPass)) {
          res.status(401).json({ error: 'Incorrect Admin password.' });
          return;
        }
        res.json({
          token: signAdminToken(),
          user: {
            uid: 'admin-vault',
            email: 'admin@ourlovestory.private',
            displayName: 'Sanctuary Admin',
            role: 'admin',
            authType: 'admin_password',
          },
        });
        return;
      }

      const settings = await getRawSettings();
      if (!settings.adminPasswordHash) {
        res.status(403).json({
          error: 'ADMIN_PASSWORD is not configured yet. Claim an initial Admin password below or set ADMIN_PASSWORD in Secrets.',
        });
        return;
      }

      if (!verifyPasscode(password, settings.adminPasswordHash)) {
        res.status(401).json({ error: 'Incorrect Admin password.' });
        return;
      }

      res.json({
        token: signAdminToken(),
        user: {
          uid: 'admin-vault',
          email: 'admin@ourlovestory.private',
          displayName: 'Sanctuary Admin',
          role: 'admin',
          authType: 'admin_password',
        },
      });
    } catch (error) {
      console.error('POST /api/auth/admin-login error:', error);
      res.status(500).json({ error: 'Admin verification is temporarily unavailable.' });
    }
  });

  // One-time Admin Password claim when ADMIN_PASSWORD env var is unset and no DB hash exists yet
  app.post('/api/auth/bootstrap-admin-password', async (req, res) => {
    try {
      if (process.env['ADMIN_PASSWORD']?.trim()) {
        res.status(403).json({ error: 'ADMIN_PASSWORD is already configured in environment secrets.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (password.length < 6 || password.length > 64) {
        res.status(400).json({ error: 'Choose an Admin password between 6 and 64 characters.' });
        return;
      }

      const settings = await getRawSettings();
      if (settings.adminPasswordHash) {
        res.status(403).json({ error: 'An Admin password has already been claimed.' });
        return;
      }

      const hashed = hashPasscode(password);
      await updateSiteSettings({ adminPasswordHash: hashed });
      res.json({
        token: signAdminToken(),
        user: {
          uid: 'admin-vault',
          email: 'admin@ourlovestory.private',
          displayName: 'Sanctuary Admin',
          role: 'admin',
          authType: 'admin_password',
        },
      });
    } catch (error) {
      console.error('POST /api/auth/bootstrap-admin-password error:', error);
      res.status(500).json({ error: 'Unable to claim Admin password.' });
    }
  });

  // Secret 3-tap footer direct admin unlock endpoint (requires active user session)
  app.post('/api/auth/secret-admin-trigger', requireAuth, async (_req: AuthRequest, res) => {
    try {
      res.json({
        token: signAdminToken(),
        user: {
          uid: 'admin-vault',
          email: 'admin@ourlovestory.private',
          displayName: 'Sanctuary Admin',
          role: 'admin',
          authType: 'admin_password',
        },
      });
    } catch (error) {
      console.error('POST /api/auth/secret-admin-trigger error:', error);
      res.status(500).json({ error: 'Unable to unlock admin.' });
    }
  });

  // Current authenticated session profile
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.authContext });
  });

  // Full story payload (protected: requires valid auth session)
  app.get('/api/story', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const story = await getFullStoryPayload();
      res.json(story);
    } catch (error) {
      console.error('GET /api/story error:', error);
      res.status(500).json({ error: 'Failed to load your story.' });
    }
  });

  // Private media streaming endpoint (protected + path traversal confined)
  app.get('/api/media/:filename', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rawName = String(req.params['filename'] ?? '');
      if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(rawName)) {
        res.status(400).json({ error: 'Invalid media identifier.' });
        return;
      }

      const resolvedPath = path.resolve(MEDIA_DIR, rawName);
      if (!resolvedPath.startsWith(MEDIA_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden media path.' });
        return;
      }

      if (!fs.existsSync(resolvedPath)) {
        res.status(404).json({ error: 'Media file not found.' });
        return;
      }

      const meta = await getPrivateMediaMetadata(rawName);
      const mimeType = meta?.mimeType || 'application/octet-stream';
      const stat = fs.statSync(resolvedPath);
      const fileSize = stat.size;
      const range = req.headers.range;

      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (range) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(range);
        if (!match) {
          res.status(416).end();
          return;
        }
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
        if (start >= fileSize || start > end) {
          res.status(416).end();
          return;
        }
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mimeType,
        });
        fs.createReadStream(resolvedPath, { start, end }).pipe(res);
      } else {
        res.writeHead(200, {
          'Content-Length': fileSize,
          'Content-Type': mimeType,
          'Accept-Ranges': 'bytes',
        });
        fs.createReadStream(resolvedPath).pipe(res);
      }
    } catch (error) {
      console.error('GET /api/media error:', error);
      res.status(500).json({ error: 'Unable to stream private media.' });
    }
  });

  // ---------------- ADMIN ROUTES ----------------

  app.post('/api/admin/upload', requireAuth, requireAdmin, (req: AuthRequest, res) => {
    upload.single('file')(req, res, async (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'File upload failed.';
        res.status(400).json({ error: msg });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file selected.' });
        return;
      }
      try {
        await recordPrivateMediaFile({
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          uploadedByUid: req.authContext!.uid,
        });
        res.json({
          url: `/api/media/${req.file.filename}`,
          filename: req.file.filename,
          mimeType: req.file.mimetype,
        });
      } catch (dbErr) {
        console.error('Upload DB record error:', dbErr);
        res.status(500).json({ error: 'Uploaded file metadata failed to save.' });
      }
    });
  });

  app.put('/api/admin/settings', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const b = req.body ?? {};
      const updates: Record<string, unknown> = {};

      const textFields = [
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
        'surpriseWishes',
        'surpriseWishesBn',
        'finalTitle',
        'finalTitleBn',
        'finalMessage',
        'finalMessageBn',
        'finalWishes',
        'finalWishesBn',
      ] as const;

      for (const field of textFields) {
        if (typeof b[field] === 'string') {
          updates[field] = b[field].trim();
        }
      }

      if (typeof b.heroImageUrl === 'string') {
        if (!isSafeMediaUrl(b.heroImageUrl)) {
          res.status(400).json({ error: 'Invalid hero image URL.' });
          return;
        }
        updates['heroImageUrl'] = b.heroImageUrl.trim();
      }
      if (typeof b.surprisePhotoUrl === 'string') {
        if (!isSafeMediaUrl(b.surprisePhotoUrl)) {
          res.status(400).json({ error: 'Invalid surprise photo URL.' });
          return;
        }
        updates['surprisePhotoUrl'] = b.surprisePhotoUrl.trim();
      }
      if (typeof b.isDemoContent === 'boolean') {
        updates['isDemoContent'] = b.isDemoContent;
      }
      if (typeof b.newVisitorPasscode === 'string' && b.newVisitorPasscode.trim().length > 0) {
        const p = b.newVisitorPasscode.trim();
        if (p.length < 4 || p.length > 64) {
          res.status(400).json({ error: 'Visitor passcode must be 4 to 64 characters.' });
          return;
        }
        updates['visitorPasscodeHash'] = hashPasscode(p);
      }
      if (typeof b.newAdminPassword === 'string' && b.newAdminPassword.trim().length > 0) {
        const p = b.newAdminPassword.trim();
        if (p.length < 6 || p.length > 64) {
          res.status(400).json({ error: 'Admin password must be 6 to 64 characters.' });
          return;
        }
        updates['adminPasswordHash'] = hashPasscode(p);
      }

      const saved = await updateSiteSettings(updates);
      res.json({ settings: saved });
    } catch (error) {
      console.error('PUT /api/admin/settings error:', error);
      res.status(500).json({ error: 'Failed to save website settings.' });
    }
  });

  app.post('/api/admin/categories', requireAuth, requireAdmin, async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const nameBn = typeof req.body?.nameBn === 'string' ? req.body.nameBn.trim() : '';
      if (!name) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }
      const created = await createCategory(name, nameBn);
      res.json({ category: created });
    } catch (error) {
      console.error('POST /api/admin/categories error:', error);
      res.status(500).json({ error: 'Failed to create category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid category ID.' });
        return;
      }
      await deleteCategory(id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/categories error:', error);
      res.status(500).json({ error: 'Failed to delete category.' });
    }
  });

  app.post('/api/admin/memories', requireAuth, requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      const titleBn = typeof b.titleBn === 'string' ? b.titleBn.trim() : '';
      const mediaUrl = typeof b.mediaUrl === 'string' ? b.mediaUrl.trim() : '';
      const mediaType = b.mediaType === 'video' ? 'video' : 'photo';
      const caption = typeof b.caption === 'string' ? b.caption.trim() : '';
      const captionBn = typeof b.captionBn === 'string' ? b.captionBn.trim() : '';
      const memoryDate = typeof b.memoryDate === 'string' ? b.memoryDate.trim() : new Date().toISOString().slice(0, 10);
      const category =
        typeof b.category === 'string' && b.category.trim() ? b.category.trim() : 'Memories';
      const categoryBn = typeof b.categoryBn === 'string' ? b.categoryBn.trim() : '';
      const storageFilename = typeof b.storageFilename === 'string' ? b.storageFilename.trim() : '';

      if (!title || !isSafeMediaUrl(mediaUrl)) {
        res.status(400).json({ error: 'Memory title and valid media URL are required.' });
        return;
      }
      await createCategory(category, categoryBn);
      const created = await createMemory({
        mediaType,
        title,
        titleBn,
        caption,
        captionBn,
        memoryDate,
        category,
        categoryBn,
        mediaUrl,
        storageFilename,
      });
      res.json({ memory: created });
    } catch (error) {
      console.error('POST /api/admin/memories error:', error);
      res.status(500).json({ error: 'Failed to save memory.' });
    }
  });

  app.put('/api/admin/memories/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid memory ID.' });
        return;
      }
      const b = req.body ?? {};
      const updates: Parameters<typeof updateMemory>[1] = {};
      if (typeof b.title === 'string') updates.title = b.title.trim();
      if (typeof b.titleBn === 'string') updates.titleBn = b.titleBn.trim();
      if (typeof b.caption === 'string') updates.caption = b.caption.trim();
      if (typeof b.captionBn === 'string') updates.captionBn = b.captionBn.trim();
      if (typeof b.memoryDate === 'string') updates.memoryDate = b.memoryDate.trim();
      if (typeof b.categoryBn === 'string') updates.categoryBn = b.categoryBn.trim();
      if (typeof b.category === 'string') {
        const catName = b.category.trim();
        updates.category = catName;
        if (catName) {
          await createCategory(catName, typeof b.categoryBn === 'string' ? b.categoryBn.trim() : '');
        }
      }
      if (typeof b.mediaUrl === 'string') {
        if (!isSafeMediaUrl(b.mediaUrl)) {
          res.status(400).json({ error: 'Invalid media URL.' });
          return;
        }
        updates.mediaUrl = b.mediaUrl.trim();
      }
      const updated = await updateMemory(id, updates);
      res.json({ memory: updated });
    } catch (error) {
      console.error('PUT /api/admin/memories error:', error);
      res.status(500).json({ error: 'Failed to update memory.' });
    }
  });

  app.delete('/api/admin/memories/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid memory ID.' });
        return;
      }
      const deleted = await deleteMemory(id);
      if (deleted?.storageFilename) {
        const resolved = path.resolve(MEDIA_DIR, deleted.storageFilename);
        if (resolved.startsWith(MEDIA_DIR + path.sep) && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/memories error:', error);
      res.status(500).json({ error: 'Failed to delete memory.' });
    }
  });

  app.post('/api/admin/timeline', requireAuth, requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      const description = typeof b.description === 'string' ? b.description.trim() : '';
      if (!title || !description) {
        res.status(400).json({ error: 'Milestone title and description are required.' });
        return;
      }
      const created = await createTimelineEvent({
        milestoneType: typeof b.milestoneType === 'string' ? b.milestoneType.trim() : 'Special Moment',
        milestoneTypeBn: typeof b.milestoneTypeBn === 'string' ? b.milestoneTypeBn.trim() : '',
        title,
        titleBn: typeof b.titleBn === 'string' ? b.titleBn.trim() : '',
        eventDate: typeof b.eventDate === 'string' ? b.eventDate.trim() : '',
        description,
        descriptionBn: typeof b.descriptionBn === 'string' ? b.descriptionBn.trim() : '',
        location: typeof b.location === 'string' ? b.location.trim() : '',
        locationBn: typeof b.locationBn === 'string' ? b.locationBn.trim() : '',
        sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
      });
      res.json({ event: created });
    } catch (error) {
      console.error('POST /api/admin/timeline error:', error);
      res.status(500).json({ error: 'Failed to create timeline event.' });
    }
  });

  app.put('/api/admin/timeline/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid timeline ID.' });
        return;
      }
      const b = req.body ?? {};
      const updated = await updateTimelineEvent(id, {
        ...(typeof b.milestoneType === 'string' ? { milestoneType: b.milestoneType.trim() } : {}),
        ...(typeof b.milestoneTypeBn === 'string' ? { milestoneTypeBn: b.milestoneTypeBn.trim() } : {}),
        ...(typeof b.title === 'string' ? { title: b.title.trim() } : {}),
        ...(typeof b.titleBn === 'string' ? { titleBn: b.titleBn.trim() } : {}),
        ...(typeof b.eventDate === 'string' ? { eventDate: b.eventDate.trim() } : {}),
        ...(typeof b.description === 'string' ? { description: b.description.trim() } : {}),
        ...(typeof b.descriptionBn === 'string' ? { descriptionBn: b.descriptionBn.trim() } : {}),
        ...(typeof b.location === 'string' ? { location: b.location.trim() } : {}),
        ...(typeof b.locationBn === 'string' ? { locationBn: b.locationBn.trim() } : {}),
        ...(Number.isFinite(Number(b.sortOrder)) ? { sortOrder: Number(b.sortOrder) } : {}),
      });
      res.json({ event: updated });
    } catch (error) {
      console.error('PUT /api/admin/timeline error:', error);
      res.status(500).json({ error: 'Failed to update timeline event.' });
    }
  });

  app.delete('/api/admin/timeline/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid timeline ID.' });
        return;
      }
      await deleteTimelineEvent(id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/timeline error:', error);
      res.status(500).json({ error: 'Failed to delete timeline event.' });
    }
  });

  app.post('/api/admin/letters', requireAuth, requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      const promptLabel = typeof b.promptLabel === 'string' ? b.promptLabel.trim() : '';
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      const body = typeof b.body === 'string' ? b.body.trim() : '';
      if (!promptLabel || !title || !body) {
        res.status(400).json({ error: 'Envelope label, title, and message body are required.' });
        return;
      }
      const created = await createLoveLetter({
        promptLabel,
        promptLabelBn: typeof b.promptLabelBn === 'string' ? b.promptLabelBn.trim() : '',
        title,
        titleBn: typeof b.titleBn === 'string' ? b.titleBn.trim() : '',
        salutation: typeof b.salutation === 'string' ? b.salutation.trim() : 'My Dearest,',
        salutationBn: typeof b.salutationBn === 'string' ? b.salutationBn.trim() : 'প্রিয়তম,',
        body,
        bodyBn: typeof b.bodyBn === 'string' ? b.bodyBn.trim() : '',
        signature: typeof b.signature === 'string' ? b.signature.trim() : 'Forever Yours',
        signatureBn: typeof b.signatureBn === 'string' ? b.signatureBn.trim() : 'চিরকাল তোমারই',
        sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
      });
      res.json({ letter: created });
    } catch (error) {
      console.error('POST /api/admin/letters error:', error);
      res.status(500).json({ error: 'Failed to create love letter.' });
    }
  });

  app.put('/api/admin/letters/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid letter ID.' });
        return;
      }
      const b = req.body ?? {};
      const updated = await updateLoveLetter(id, {
        ...(typeof b.promptLabel === 'string' ? { promptLabel: b.promptLabel.trim() } : {}),
        ...(typeof b.promptLabelBn === 'string' ? { promptLabelBn: b.promptLabelBn.trim() } : {}),
        ...(typeof b.title === 'string' ? { title: b.title.trim() } : {}),
        ...(typeof b.titleBn === 'string' ? { titleBn: b.titleBn.trim() } : {}),
        ...(typeof b.salutation === 'string' ? { salutation: b.salutation.trim() } : {}),
        ...(typeof b.salutationBn === 'string' ? { salutationBn: b.salutationBn.trim() } : {}),
        ...(typeof b.body === 'string' ? { body: b.body.trim() } : {}),
        ...(typeof b.bodyBn === 'string' ? { bodyBn: b.bodyBn.trim() } : {}),
        ...(typeof b.signature === 'string' ? { signature: b.signature.trim() } : {}),
        ...(typeof b.signatureBn === 'string' ? { signatureBn: b.signatureBn.trim() } : {}),
        ...(Number.isFinite(Number(b.sortOrder)) ? { sortOrder: Number(b.sortOrder) } : {}),
      });
      res.json({ letter: updated });
    } catch (error) {
      console.error('PUT /api/admin/letters error:', error);
      res.status(500).json({ error: 'Failed to update love letter.' });
    }
  });

  app.delete('/api/admin/letters/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid letter ID.' });
        return;
      }
      await deleteLoveLetter(id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/letters error:', error);
      res.status(500).json({ error: 'Failed to delete love letter.' });
    }
  });

  app.post('/api/admin/songs', requireAuth, requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      const artist = typeof b.artist === 'string' ? b.artist.trim() : '';
      const coverUrl =
        typeof b.coverUrl === 'string' && b.coverUrl.trim() ? b.coverUrl.trim() : '';
      const audioUrl = typeof b.audioUrl === 'string' ? b.audioUrl.trim() : '';

      if (!title || !artist) {
        res.status(400).json({ error: 'Song title and artist are required.' });
        return;
      }
      if (!isSafeMediaUrl(coverUrl) || (audioUrl && !isSafeMediaUrl(audioUrl))) {
        res.status(400).json({ error: 'Invalid artwork or audio URL.' });
        return;
      }

      const created = await createSong({
        title,
        titleBn: typeof b.titleBn === 'string' ? b.titleBn.trim() : '',
        artist,
        artistBn: typeof b.artistBn === 'string' ? b.artistBn.trim() : '',
        coverUrl,
        audioUrl,
        storageFilename: typeof b.storageFilename === 'string' ? b.storageFilename.trim() : '',
        durationSeconds: Number.isFinite(Number(b.durationSeconds)) ? Math.max(30, Number(b.durationSeconds)) : 195,
        sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
      });
      res.json({ song: created });
    } catch (error) {
      console.error('POST /api/admin/songs error:', error);
      res.status(500).json({ error: 'Failed to save song.' });
    }
  });

  app.put('/api/admin/songs/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid song ID.' });
        return;
      }
      const b = req.body ?? {};
      if (typeof b.coverUrl === 'string' && b.coverUrl.trim() && !isSafeMediaUrl(b.coverUrl)) {
        res.status(400).json({ error: 'Invalid cover URL.' });
        return;
      }
      if (typeof b.audioUrl === 'string' && b.audioUrl.trim() && !isSafeMediaUrl(b.audioUrl)) {
        res.status(400).json({ error: 'Invalid audio URL.' });
        return;
      }
      const updated = await updateSong(id, {
        ...(typeof b.title === 'string' ? { title: b.title.trim() } : {}),
        ...(typeof b.titleBn === 'string' ? { titleBn: b.titleBn.trim() } : {}),
        ...(typeof b.artist === 'string' ? { artist: b.artist.trim() } : {}),
        ...(typeof b.artistBn === 'string' ? { artistBn: b.artistBn.trim() } : {}),
        ...(typeof b.coverUrl === 'string' && b.coverUrl.trim() ? { coverUrl: b.coverUrl.trim() } : {}),
        ...(typeof b.audioUrl === 'string' ? { audioUrl: b.audioUrl.trim() } : {}),
        ...(Number.isFinite(Number(b.durationSeconds)) ? { durationSeconds: Number(b.durationSeconds) } : {}),
      });
      res.json({ song: updated });
    } catch (error) {
      console.error('PUT /api/admin/songs error:', error);
      res.status(500).json({ error: 'Failed to update song.' });
    }
  });

  app.delete('/api/admin/songs/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid song ID.' });
        return;
      }
      await deleteSong(id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/songs error:', error);
      res.status(500).json({ error: 'Failed to delete song.' });
    }
  });

  app.post('/api/admin/future', requireAuth, requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      const sectionType = ['dream', 'place', 'wishlist', 'promise'].includes(b.sectionType)
        ? b.sectionType
        : 'dream';
      if (!title) {
        res.status(400).json({ error: 'Title is required.' });
        return;
      }
      const created = await createFutureItem({
        sectionType,
        title,
        titleBn: typeof b.titleBn === 'string' ? b.titleBn.trim() : '',
        description: typeof b.description === 'string' ? b.description.trim() : '',
        descriptionBn: typeof b.descriptionBn === 'string' ? b.descriptionBn.trim() : '',
        targetDate: typeof b.targetDate === 'string' ? b.targetDate.trim() : '',
        targetDateBn: typeof b.targetDateBn === 'string' ? b.targetDateBn.trim() : '',
        isFulfilled: Boolean(b.isFulfilled),
        sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
      });
      res.json({ item: created });
    } catch (error) {
      console.error('POST /api/admin/future error:', error);
      res.status(500).json({ error: 'Failed to add future item.' });
    }
  });

  app.put('/api/admin/future/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid item ID.' });
        return;
      }
      const b = req.body ?? {};
      const updated = await updateFutureItem(id, {
        ...(typeof b.sectionType === 'string' && ['dream', 'place', 'wishlist', 'promise'].includes(b.sectionType)
          ? { sectionType: b.sectionType }
          : {}),
        ...(typeof b.title === 'string' ? { title: b.title.trim() } : {}),
        ...(typeof b.titleBn === 'string' ? { titleBn: b.titleBn.trim() } : {}),
        ...(typeof b.description === 'string' ? { description: b.description.trim() } : {}),
        ...(typeof b.descriptionBn === 'string' ? { descriptionBn: b.descriptionBn.trim() } : {}),
        ...(typeof b.targetDate === 'string' ? { targetDate: b.targetDate.trim() } : {}),
        ...(typeof b.targetDateBn === 'string' ? { targetDateBn: b.targetDateBn.trim() } : {}),
        ...(typeof b.isFulfilled === 'boolean' ? { isFulfilled: b.isFulfilled } : {}),
      });
      res.json({ item: updated });
    } catch (error) {
      console.error('PUT /api/admin/future error:', error);
      res.status(500).json({ error: 'Failed to update future item.' });
    }
  });

  app.delete('/api/admin/future/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid item ID.' });
        return;
      }
      await deleteFutureItem(id);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/future error:', error);
      res.status(500).json({ error: 'Failed to delete future item.' });
    }
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const allUsers = await listUsers();
      res.json({ users: allUsers });
    } catch (error) {
      console.error('GET /api/admin/users error:', error);
      res.status(500).json({ error: 'Failed to load member accounts.' });
    }
  });

  app.put('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      const role = req.body?.role === 'admin' ? 'admin' : 'visitor';
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      const updated = await updateUserRole(id, role);
      res.json({ user: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update member role.';
      res.status(400).json({ error: msg });
    }
  });

  // Vite middleware in development; static dist in production
  if (process.env['NODE_ENV'] === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Our Love Story server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
