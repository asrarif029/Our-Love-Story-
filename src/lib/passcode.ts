import crypto from 'crypto';

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Ephemeral fallback ensures tokens stay verifiable in-process if SESSION_SECRET is unset
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env['SESSION_SECRET'] || EPHEMERAL_SECRET;
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(passcode, salt, SCRYPT_KEYLEN);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export interface SignedSessionPayload {
  sub: string;
  role: 'visitor' | 'admin';
  authType: 'passcode' | 'admin_password';
  exp: number;
}

function signToken(prefix: 'v1' | 'a1', payload: SignedSessionPayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${prefix}.${encodedPayload}`)
    .digest('base64url');
  return `${prefix}.${encodedPayload}.${sig}`;
}

function verifyToken(
  token: string,
  expectedPrefix: 'v1' | 'a1',
): SignedSessionPayload | null {
  if (!token.startsWith(`${expectedPrefix}.`)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${expectedPrefix}.${encodedPayload}`)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as SignedSessionPayload;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function signVisitorToken(): string {
  return signToken('v1', {
    sub: 'private-guest',
    role: 'visitor',
    authType: 'passcode',
    exp: Date.now() + SESSION_TTL_MS,
  });
}

export function verifyVisitorToken(token: string): SignedSessionPayload | null {
  const parsed = verifyToken(token, 'v1');
  if (!parsed || parsed.role !== 'visitor' || parsed.authType !== 'passcode') {
    return null;
  }
  return parsed;
}

export function signAdminToken(): string {
  return signToken('a1', {
    sub: 'admin-vault',
    role: 'admin',
    authType: 'admin_password',
    exp: Date.now() + SESSION_TTL_MS,
  });
}

export function verifyAdminToken(token: string): SignedSessionPayload | null {
  const parsed = verifyToken(token, 'a1');
  if (!parsed || parsed.role !== 'admin' || parsed.authType !== 'admin_password') {
    return null;
  }
  return parsed;
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/api/media/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
