import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCM0XLJtNZvhhdYiGWf2WEUNGVBrpm2COc',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'premium-anniversary-website.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'premium-anniversary-website',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'premium-anniversary-website.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '899005065350',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:899005065350:web:1474fa7b69e5eb5aec8907',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-CF9C3SGVQ0',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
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
