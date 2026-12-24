import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface AuthenticatedRequest extends Request {
  authUid?: string;
  authEmail?: string;
}

function readFirebaseProjectId(): string {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: string };
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId is missing in firebase-applet-config.json.');
  }
  return parsed.projectId;
}

export function getFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }

  // 1. Support FIREBASE_SERVICE_ACCOUNT_JSON from environment (Vercel / production)
  const envServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (envServiceAccount) {
    try {
      const parsedKey = JSON.parse(envServiceAccount);
      return initializeApp({
        credential: cert(parsedKey),
        projectId: parsedKey.project_id || readFirebaseProjectId(),
      });
    } catch (err) {
      console.warn('Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON from env:', err);
    }
  }

  // 2. Support local ./serviceAccountKey.json when present
  const localKeyPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
  if (fs.existsSync(localKeyPath)) {
    try {
      const rawKey = fs.readFileSync(localKeyPath, 'utf8');
      const parsedKey = JSON.parse(rawKey);
      return initializeApp({
        credential: cert(parsedKey),
        projectId: parsedKey.project_id || readFirebaseProjectId(),
      });
    } catch (err) {
      console.warn('Failed to read local serviceAccountKey.json:', err);
    }
  }

  // 3. Fallback to default project ID from firebase-applet-config.json
  return initializeApp({
    projectId: readFirebaseProjectId(),
  });
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      ok: false,
      error: 'Authentication required. Please sign in to Kredo.',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({
      ok: false,
      error: 'Missing Firebase ID token.',
    });
    return;
  }

  try {
    const app = getFirebaseAdminApp();
    const decoded = await getAuth(app).verifyIdToken(idToken);
    req.authUid = decoded.uid;
    req.authEmail = decoded.email;
    next();
  } catch {
    res.status(401).json({
      ok: false,
      error: 'Your session token is invalid or expired. Please sign in again.',
    });
  }
}
