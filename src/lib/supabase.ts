import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://qxedollrctsuittfksyf.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_U3wzcJI6-_ikp7THDZmwjg_JUhdsz5K';

export const SUPABASE_BUCKET =
  import.meta.env.VITE_SUPABASE_BUCKET || 'love-story-photos';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'audio/'];
const ALLOWED_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
  'heic',
  'mp4',
  'webm',
  'mov',
  'mp3',
  'wav',
  'm4a',
  'ogg',
]);
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

function sanitizeExtension(filename: string, mimeType: string): string {
  const rawExt = filename.includes('.') ? filename.split('.').pop()?.toLowerCase() || '' : '';
  const cleanExt = rawExt.replace(/[^a-z0-9]/g, '');
  if (cleanExt && ALLOWED_EXTENSIONS.has(cleanExt)) {
    return cleanExt;
  }
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/gif') return 'gif';
  if (mimeType === 'video/mp4') return 'mp4';
  if (mimeType === 'video/webm') return 'webm';
  if (mimeType === 'audio/mpeg') return 'mp3';
  if (mimeType === 'audio/wav') return 'wav';
  return 'bin';
}

function createUniqueFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function uploadFileToSupabase(
  file: File,
  folder = 'memories',
): Promise<{ url: string; filename: string }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File is too large. Maximum allowed size is 50 MB.');
  }

  const ext = sanitizeExtension(file.name, file.type);
  const mimeAllowed =
    ALLOWED_MIME_PREFIXES.some((prefix) => file.type.startsWith(prefix)) ||
    ALLOWED_EXTENSIONS.has(ext);

  if (!mimeAllowed) {
    throw new Error('Unsupported file type. Please choose an image, video, or audio file.');
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '') || 'uploads';
  const filePath = `${safeFolder}/${Date.now()}-${createUniqueFileId()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, file, {
      contentType: file.type || undefined,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    const msg = error.message || 'Supabase upload failed.';
    if (msg.toLowerCase().includes('bucket') && msg.toLowerCase().includes('not found')) {
      throw new Error(
        `Supabase bucket "${SUPABASE_BUCKET}" was not found. Please create a public bucket named "${SUPABASE_BUCKET}".`,
      );
    }
    if (
      msg.toLowerCase().includes('row-level security') ||
      msg.toLowerCase().includes('policy') ||
      msg.toLowerCase().includes('unauthorized')
    ) {
      throw new Error(
        `Supabase Storage policy blocked the upload. Please allow INSERT/SELECT on bucket "${SUPABASE_BUCKET}".`,
      );
    }
    throw new Error(msg);
  }

  const uploadedPath = data?.path || filePath;
  const { data: publicData } = supabase.storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(uploadedPath);

  if (!publicData?.publicUrl) {
    throw new Error('Could not obtain public URL from Supabase Storage.');
  }

  return {
    url: publicData.publicUrl,
    filename: uploadedPath,
  };
}

export async function deleteFileFromSupabase(storagePath: string): Promise<void> {
  const cleanPath = storagePath.trim();
  if (!cleanPath || cleanPath.startsWith('/api/') || cleanPath.startsWith('http')) {
    return;
  }
  await supabase.storage.from(SUPABASE_BUCKET).remove([cleanPath]).catch(() => undefined);
}
