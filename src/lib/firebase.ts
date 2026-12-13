import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD02HJeNQOtvq1SfsveeBJ_xLFLanO0FdU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'our-love-story-251e0.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'our-love-story-251e0',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'our-love-story-251e0.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '183917794833',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:183917794833:web:ae7914cc653b9010f903b0',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-SVDEZ3P220',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
if (typeof window !== 'undefined') {
  void isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => undefined);
}
export const auth = getAuth(app);
export const db = (() => {
  try {
    return initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
})();
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory session tokens (never stored in localStorage/sessionStorage)
let inMemoryVisitorToken: string | null = null;
let inMemoryAdminToken: string | null = null;

export function setVisitorSessionToken(token: string | null): void {
  inMemoryVisitorToken = token;
}

export function getVisitorSessionToken(): string | null {
  return inMemoryVisitorToken;
}

export function setAdminSessionToken(token: string | null): void {
  inMemoryAdminToken = token;
}

export function getAdminSessionToken(): string | null {
  return inMemoryAdminToken;
}

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export async function signOutFirebaseOnly(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function logOutAll(): Promise<void> {
  inMemoryVisitorToken = null;
  inMemoryAdminToken = null;
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function getActiveBearerToken(preferAdmin = false): Promise<string | null> {
  if (preferAdmin && inMemoryAdminToken) {
    return inMemoryAdminToken;
  }
  if (inMemoryAdminToken) {
    return inMemoryAdminToken;
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    return user.getIdToken();
  }
  return inMemoryVisitorToken;
}

export async function authFetch(
  input: string,
  init: RequestInit = {},
  preferAdmin = false,
): Promise<Response> {
  const token = await getActiveBearerToken(preferAdmin);
  if (!token) {
    throw new Error('Authentication required.');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(input, { ...init, headers });
}
