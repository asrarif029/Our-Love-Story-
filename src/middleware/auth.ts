import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyAdminToken, verifyVisitorToken } from '../lib/passcode.ts';
import { syncFirebaseUser } from '../db/repository.ts';

export interface AuthContext {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'visitor';
  authType: 'firebase' | 'passcode' | 'admin_password';
}

export interface AuthRequest extends Request {
  authContext?: AuthContext;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required to enter Our Love Story.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  // 1. Check server-signed dedicated Admin Password session token
  if (token.startsWith('a1.')) {
    const adminSession = verifyAdminToken(token);
    if (!adminSession) {
      res.status(401).json({ error: 'Your admin session has expired. Please sign in again.' });
      return;
    }
    req.authContext = {
      uid: adminSession.sub,
      email: 'admin@ourlovestory.private',
      displayName: 'Sanctuary Admin',
      role: 'admin',
      authType: 'admin_password',
    };
    next();
    return;
  }

  // 2. Check server-signed visitor passcode session token
  if (token.startsWith('v1.')) {
    const visitor = verifyVisitorToken(token);
    if (!visitor) {
      res.status(401).json({ error: 'Your private session has expired. Please enter the passcode again.' });
      return;
    }
    req.authContext = {
      uid: visitor.sub,
      email: 'guest@ourlovestory.private',
      displayName: 'Invited Guest',
      role: 'visitor',
      authType: 'passcode',
    };
    next();
    return;
  }

  // 3. Verify Firebase ID Token cryptographically for any Google user
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email =
      typeof decoded.email === 'string' && decoded.email.trim()
        ? decoded.email.trim().toLowerCase()
        : `${decoded.uid}@firebase.user`;
    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim()
        ? decoded.name
        : email.split('@')[0] || 'Member';
    const userRecord = await syncFirebaseUser(decoded.uid, email, displayName);
    const role = userRecord.role === 'admin' ? 'admin' : 'visitor';

    req.authContext = {
      uid: decoded.uid,
      email: userRecord.email,
      displayName: userRecord.displayName || displayName,
      role,
      authType: 'firebase',
    };
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.authContext) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authContext.role !== 'admin') {
    res.status(403).json({ error: 'Admin password verification is required for this action.' });
    return;
  }
  next();
};
