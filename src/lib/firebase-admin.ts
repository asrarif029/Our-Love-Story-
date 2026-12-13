import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId =
  process.env['FIREBASE_PROJECT_ID']?.trim() ||
  process.env['VITE_FIREBASE_PROJECT_ID']?.trim() ||
  'premium-anniversary-website';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId,
    });

export const adminAuth = getAuth(adminApp);
