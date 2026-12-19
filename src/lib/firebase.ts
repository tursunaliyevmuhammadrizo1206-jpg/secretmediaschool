import { initializeApp, getApps, getApp, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { INTERNAL_EMAIL_DOMAIN } from '../types/school';

const primaryApp: FirebaseApp = getApps().some((a) => a.name === '[DEFAULT]')
  ? getApp('[DEFAULT]')
  : initializeApp(firebaseConfig);

export const db: Firestore = getFirestore(
  primaryApp,
  firebaseConfig.firestoreDatabaseId
);
export const auth: Auth = getAuth(primaryApp);
export const storage: FirebaseStorage = getStorage(primaryApp);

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

export function loginToEmail(login: string): string {
  const clean = login.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  return `${clean}@${INTERNAL_EMAIL_DOMAIN}`;
}

export function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['"`’‘]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Creates a Firebase Auth account using a secondary named Firebase App instance
 * so the currently signed-in Director stays signed in.
 */
export async function createTeacherAuthAccount(
  login: string,
  password: string
): Promise<{ uid: string; email: string }> {
  const secondaryName = 'secondaryTeacherAuthApp';
  const existingApp = getApps().find((a) => a.name === secondaryName);
  const secondaryApp = existingApp
    ? existingApp
    : initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  const email = loginToEmail(login);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      password
    );
    const uid = credential.user.uid;
    await signOut(secondaryAuth);
    return { uid, email };
  } finally {
    try {
      await deleteApp(secondaryApp);
    } catch {
      // Safe cleanup ignore
    }
  }
}

// Startup connectivity test
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Firebase konfiguratsiyasini tekshiring: client offline.');
    }
  }
}
void testConnection();
