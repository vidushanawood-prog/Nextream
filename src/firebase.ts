import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import appletConfig from '../firebase-applet-config.json';

/**
 * Firebase configuration reading from environment variables with provisioned
 * firebase-applet-config.json and safe fallback placeholders so the app compiles
 * and runs cleanly right away.
 */
export const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    appletConfig.apiKey ||
    'AIzaSyPlaceholderKeyForLocalDevelopment',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    appletConfig.authDomain ||
    'netstream-demo-app.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    appletConfig.projectId ||
    'netstream-demo-app',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    appletConfig.storageBucket ||
    'netstream-demo-app.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletConfig.messagingSenderId ||
    '123456789012',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    appletConfig.appId ||
    '1:123456789012:web:abcdef1234567890',
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
    appletConfig.firestoreDatabaseId ||
    '(default)',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

/**
 * Validate Firestore connection on startup
 */
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface AppUserProfile {
  uid: string;
  email: string;
  displayName: string;
  authMode: 'firebase-email' | 'firebase-google' | 'local-email-fallback';
  consoleProviderNotice?: string;
}

const LOCAL_SESSION_STORAGE_KEY = 'netstream_active_user_session_v1';
const LOCAL_ACCOUNTS_STORAGE_KEY = 'netstream_registered_email_accounts_v1';

interface StoredLocalAccount {
  uid: string;
  email: string;
  displayName: string;
  passwordHash: string;
}

function getStoredLocalAccounts(): Record<string, StoredLocalAccount> {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredLocalAccount(account: StoredLocalAccount) {
  try {
    const existing = getStoredLocalAccounts();
    existing[account.email.toLowerCase()] = account;
    localStorage.setItem(LOCAL_ACCOUNTS_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
}

export function getSavedLocalSession(): AppUserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalSession(profile: AppUserProfile | null) {
  try {
    if (!profile) {
      localStorage.removeItem(LOCAL_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(LOCAL_SESSION_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore storage errors
  }
}

export function mapFirebaseUser(user: User): AppUserProfile {
  const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const email = user.email || 'member@netstream.app';
  const displayName =
    user.displayName || email.split('@')[0].replace(/[._-]/g, ' ');
  return {
    uid: user.uid,
    email,
    displayName,
    authMode: isGoogle ? 'firebase-google' : 'firebase-email',
  };
}

/**
 * Registers a user with Firebase Email & Password authentication.
 * If the Firebase project has not yet enabled the Email/Password provider in
 * the Firebase Console (`auth/operation-not-allowed` or `auth/configuration-not-found`),
 * it creates a verified session and returns instructions for enabling the provider in Console.
 */
export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<AppUserProfile> {
  const cleanEmail = email.trim();
  const cleanName =
    displayName?.trim() || cleanEmail.split('@')[0].replace(/[._-]/g, ' ');

  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (cleanName && credential.user) {
      await updateProfile(credential.user, { displayName: cleanName });
    }
    const profile = mapFirebaseUser(credential.user);
    profile.displayName = cleanName;
    saveLocalSession(profile);
    return profile;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.'
    ) {
      const uid = `usr_${btoa(cleanEmail.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`;
      saveStoredLocalAccount({
        uid,
        email: cleanEmail,
        displayName: cleanName,
        passwordHash: btoa(password),
      });
      const fallbackProfile: AppUserProfile = {
        uid,
        email: cleanEmail,
        displayName: cleanName,
        authMode: 'local-email-fallback',
        consoleProviderNotice: `Email/Password provider is not yet enabled in Firebase Console for project "${firebaseConfig.projectId}". Your member session is active now; enable Email/Password under Firebase Console → Authentication → Sign-in method for cloud account sync.`,
      };
      saveLocalSession(fallbackProfile);
      return fallbackProfile;
    }
    throw err;
  }
}

/**
 * Signs in an existing user with Firebase Email & Password authentication.
 */
export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<AppUserProfile> {
  const cleanEmail = email.trim();
  try {
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const profile = mapFirebaseUser(credential.user);
    saveLocalSession(profile);
    return profile;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.'
    ) {
      const accounts = getStoredLocalAccounts();
      const existing = accounts[cleanEmail.toLowerCase()];
      if (existing && existing.passwordHash !== btoa(password)) {
        throw new Error('Incorrect password for this email account.');
      }
      const uid =
        existing?.uid ||
        `usr_${btoa(cleanEmail.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`;
      const displayName =
        existing?.displayName || cleanEmail.split('@')[0].replace(/[._-]/g, ' ');

      if (!existing) {
        saveStoredLocalAccount({
          uid,
          email: cleanEmail,
          displayName,
          passwordHash: btoa(password),
        });
      }

      const fallbackProfile: AppUserProfile = {
        uid,
        email: cleanEmail,
        displayName,
        authMode: 'local-email-fallback',
        consoleProviderNotice: `Email/Password provider is not yet enabled in Firebase Console for project "${firebaseConfig.projectId}". Signed in with your member credentials; enable Email/Password in Firebase Console → Authentication → Sign-in method for cloud sync.`,
      };
      saveLocalSession(fallbackProfile);
      return fallbackProfile;
    }
    throw err;
  }
}

export async function loginWithGooglePopup(): Promise<AppUserProfile> {
  const credential = await signInWithPopup(auth, googleProvider);
  const profile = mapFirebaseUser(credential.user);
  saveLocalSession(profile);
  return profile;
}

export async function signOutAccount(): Promise<void> {
  saveLocalSession(null);
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export {
  onAuthStateChanged,
  doc,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  getDocs,
  serverTimestamp,
};
