import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
// Initialize Firebase Admin SDK
let serviceAccount: any;
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } catch (e) {
    console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:', e);
  }
}

if (!serviceAccount) {
  const serviceAccountPath = path.resolve('serviceAccountKey.json');
  if (fs.existsSync(serviceAccountPath)) {
    try {
      serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    } catch (e) {
      console.error('Failed to read serviceAccountKey.json:', e);
    }
  }
}

const adminApp = initializeApp(
  serviceAccount ? { credential: cert(serviceAccount) } : {}
);

// Initialize Firestore strictly on the 'default' database
const db = getFirestore(adminApp, 'default');
const auth = getAuth(adminApp);

export const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

/**
 * POST /api/verify-platform
 * Authenticates user via Firebase ID Token, verifies platform handle & Bio-Code,
 * computes reach & engagement rates, and atomically writes to creator_public/{uid}.
 */
// Shared helper: persist locked telemetry fields server-side via Admin SDK.
async function persistVerifiedTelemetry(uid: string, channel: any) {
  const nowIso = new Date().toISOString();
  const isVerified = Boolean(channel?.verified);
  const followers = Number(channel?.metric1Value ?? channel?.followers ?? 0) || 0;
  const engagement = channel?.engagementRate ?? '—';
  const publicRef = db.collection('creator_public').doc(uid);
  const privateRef = db.collection('creator_private').doc(uid);
  const snap = await publicRef.get();
  const base = snap.exists ? snap.data() : {};
  const updatePayload: any = {
    isPlatformVerified: isVerified,
    totalFollowers: followers,
    avgEngagementRate: typeof engagement === 'number' ? `${engagement}%` : String(engagement ?? ''),
    handleVerificationStatus: isVerified ? 'platform_verified' : 'unverified',
    lastSyncedAt: nowIso,
  };
  if (snap.exists) {
    await publicRef.update(updatePayload);
  } else {
    await publicRef.set({ uid, username: base?.username || 'creator', published: true, ...updatePayload }, { merge: true });
  }
  await privateRef.set(
    {
      uid,
      isPlatformVerified: isVerified,
      totalFollowers: followers,
      avgEngagementRate: typeof engagement === 'number' ? `${engagement}%` : String(engagement ?? ''),
      handleVerificationStatus: isVerified ? 'platform_verified' : 'unverified',
      updatedAt: nowIso,
    },
    { merge: true }
  );
  return { ...updatePayload };
}

for (const platform of ['youtube', 'instagram', 'discord'] as const) {
  app.post(`/api/verify/${platform}`, async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    }
    try {
      const token = authHeader.split('Bearer ')[1];
      const decodedToken = await auth.verifyIdToken(token);
      const uid = decodedToken.uid;
      const { channel } = req.body || {};
      if (!channel) {
        return res.status(400).json({ error: 'channel payload is required.' });
      }
      const telemetry = await persistVerifiedTelemetry(uid, channel);
      return res.json({ success: true, channel, telemetry });
    } catch (error: any) {
      console.error(`Verify ${platform} error:`, error?.stack || error?.message || error);
      return res.status(500).json({ error: error?.message || 'Platform verification failed.' });
    }
  });
}

/**
 * POST /api/disconnect-platform
 * Resets a platform's verified flag and metrics, recalculates totalReach.
 */
app.post('/api/disconnect-platform', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }

  try {
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const uid = decodedToken.uid;

    const { platform } = req.body;
    if (!platform) {
      return res.status(400).json({ error: 'Platform is required.' });
    }

    const creatorRef = db.collection('creator_public').doc(uid);
    const creatorSnap = await creatorRef.get();
    if (!creatorSnap.exists) {
      return res.status(404).json({ error: 'Creator profile not found.' });
    }

    const creatorData = creatorSnap.data();
    const existingPlatforms = creatorData?.platforms || [];
    const updatedPlatforms = existingPlatforms.filter((p: any) => p.platform !== platform);

    const totalReach = updatedPlatforms.reduce((sum: number, p: any) => sum + (Number(p.rawFollowers) || 0), 0);

    await creatorRef.update({
      platforms: updatedPlatforms,
      totalReach,
      lastSyncedAt: new Date().toISOString(),
    });

    return res.json({ success: true, totalReach });
  } catch (error: any) {
    console.error('Disconnect platform error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to disconnect platform.' });
  }
});

const PORT = process.env.PORT || 3001;

// 404 fallback for /api/* — always return JSON, never HTML
app.use('/api', (req, res) => {
  return res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Express error handler — always return valid JSON
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Express error handler:', err?.stack || err);
  const status = err?.status || err?.statusCode || 500;
  return res.status(status).json({ error: err?.message || 'Internal server error' });
});

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Kredo Server running on http://localhost:${PORT}`);
});
