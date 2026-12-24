import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { initializeKitfolioAppCheck } from './appCheck';
import { logDiagnosticEvent, trackUsageMetric } from './telemetry';

// Ensure storageBucket is explicitly defined in Firebase configuration
export const STORAGE_BUCKET = firebaseConfig.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`;
export const STORAGE_BUCKET_URL = `gs://${STORAGE_BUCKET}`;

const appConfig = {
  ...firebaseConfig,
  storageBucket: STORAGE_BUCKET,
};

const app = getApps().length > 0 ? getApp() : initializeApp(appConfig);

export const auth = getAuth(app);
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Explicitly initialize storage with the configured bucket instance
export const storage = getStorage(app, STORAGE_BUCKET_URL);

// Bound upload and operation retry times so network failures fail fast without dropping valid transfers
try {
  storage.maxUploadRetryTime = 60000;
  storage.maxOperationRetryTime = 60000;
} catch {
  // Ignore in environments where properties are read-only
}

// Initialize Firebase App Check in safe monitoring mode using the initialized app
export const appCheck = initializeKitfolioAppCheck(app);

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
    providerInfo: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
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
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Firestore connection as required by Firebase integration guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    trackUsageMetric('firebase_connected');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      logDiagnosticEvent('firestore', 'Client is offline or network restricted', 'warn', error);
      console.warn('Firebase client is offline. Please check your network or configuration.');
    }
  }
}

testConnection();

export default app;
