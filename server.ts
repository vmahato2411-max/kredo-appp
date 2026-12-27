import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

let serviceAccount: any;
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (typeof serviceAccount?.private_key === 'string') {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }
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

const adminApp =
  getApps()[0] ??
  initializeApp(serviceAccount ? { credential: cert(serviceAccount) } : {});

const db = getFirestore(adminApp, 'default');
const auth = getAuth(adminApp);

async function getCachedApiData(platform: string, handle: string) {
  try {
    const cacheKey = `${platform}:${handle.toLowerCase().trim()}`;
    const snap = await db.collection('verification_cache').doc(cacheKey).get();
    if (snap.exists) {
      const data = snap.data();
      if (data && data.expiresAt > Date.now()) {
        return data.apiData;
      }
    }
  } catch (e) {
    console.error('Cache read error:', e);
  }
  return null;
}

async function setCachedApiData(platform: string, handle: string, apiData: any, ttlHours = 24) {
  try {
    const cacheKey = `${platform}:${handle.toLowerCase().trim()}`;
    await db.collection('verification_cache').doc(cacheKey).set({
      apiData,
      expiresAt: Date.now() + ttlHours * 60 * 60 * 1000,
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error('Cache write error:', e);
  }
}

export const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

function formatCount(num: number | string | undefined | null): string {
  const parsed = Number(num ?? 0);
  if (!Number.isFinite(parsed) || parsed <= 0) return '0';
  const rounded = Math.round(parsed);
  if (rounded >= 1_000_000) return `${(rounded / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (rounded >= 1_000) return `${(rounded / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(rounded);
}

function normalizeSlug(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const noProto = trimmed
    .replace(/^(https?:\/\/)?(www\.|m\.)?(discord\.gg\/|discord\.com\/invite\/)/i, '')
    .replace(
      /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(c\/|channel\/|user\/)?@?|youtu\.be\/@?|instagram\.com\/@?|instagr\.am\/@?)/i,
      ''
    );
  const beforeQuery = noProto.split(/[?#]/)[0] || '';
  const firstSegment = beforeQuery.replace(/^\/+/, '').split('/')[0] || '';
  return firstSegment.replace(/^@+/, '').replace(/\s+/g, '').replace(/\/+$/, '').toLowerCase();
}

function matchesBioCode(rawText: string | null | undefined, expectedBioCode: string): boolean {
  const expectedCode = (expectedBioCode || '').trim().toUpperCase();
  if (!expectedCode || !/^KR-[A-Z0-9]{8}$/.test(expectedCode)) return false;
  if (!rawText || typeof rawText !== 'string') return false;
  const expectedSuffix = expectedCode.slice(3);
  const normalized = rawText
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\r\n\t\u00A0]+/g, ' ')
    .toUpperCase();

  if (normalized.includes(expectedCode)) return true;
  const regex = /KR[-\s_]?([A-Z0-9]{8})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    if (match[1] === expectedSuffix) return true;
  }
  const compact = normalized.replace(/\s+/g, '');
  return compact.includes(expectedCode) || compact.includes(`KR${expectedSuffix}`);
}

function extractYouTubeLookup(rawInput: string): { type: 'id' | 'handle'; value: string; lockKey: string } {
  const trimmed = (rawInput || '').trim();
  const channelPathMatch = trimmed.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]{10,})/i);
  if (channelPathMatch?.[1]) {
    return { type: 'id', value: channelPathMatch[1], lockKey: channelPathMatch[1].toLowerCase() };
  }
  const directIdMatch = trimmed.match(/^(UC[A-Za-z0-9_-]{20,})$/);
  if (directIdMatch?.[1]) {
    return { type: 'id', value: directIdMatch[1], lockKey: directIdMatch[1].toLowerCase() };
  }
  const slug = normalizeSlug(trimmed);
  return { type: 'handle', value: slug, lockKey: slug };
}

function isAlreadyLocked(uid: string, lockKey: string, existingPlatform?: Record<string, any> | null): boolean {
  if (!uid || !lockKey || !existingPlatform) return false;
  return (
    existingPlatform.verificationVersion === 2 &&
    existingPlatform.verifiedUid === uid &&
    String(existingPlatform.verifiedHandle || '').toLowerCase().trim() === lockKey.toLowerCase().trim() &&
    (existingPlatform.isVerified === true ||
      existingPlatform.ownershipStatus === 'ownership_verified' ||
      existingPlatform.verificationState === 'ownership_verified')
  );
}

function extractIgFollowers(payload: any): { count: number; profileExists: boolean } {
  if (!payload || typeof payload !== 'object') return { count: 0, profileExists: false };
  const rawVal =
    payload?.follower_count ??
    payload?.edge_followed_by?.count ??
    payload?.user?.follower_count ??
    payload?.user_data?.follower_count ??
    payload?.data?.follower_count ??
    payload?.data?.user?.follower_count ??
    payload?.result?.follower_count ??
    payload?.followers;
  const num = rawVal !== undefined && rawVal !== null && rawVal !== '' ? Number(rawVal) : NaN;
  const count = !Number.isNaN(num) && num >= 0 ? num : 0;
  const profileExists = Boolean(
    payload?.pk ||
      payload?.fbid_v2 ||
      payload?.id ||
      payload?.user?.pk ||
      payload?.user_data?.pk ||
      payload?.data?.pk ||
      payload?.data?.user?.pk ||
      count > 0
  );
  return { count, profileExists };
}

function extractIgBio(payload: any, expectedCode: string): { bioText: string; matched: boolean } {
  if (!payload || typeof payload !== 'object') return { bioText: '', matched: false };
  const candidates = [
    payload?.biography,
    payload?.user?.biography,
    payload?.user_data?.biography,
    payload?.data?.biography,
    payload?.data?.user?.biography,
    payload?.result?.biography,
    payload?.bio,
    payload?.about,
    payload?.external_url,
    payload?.user?.external_url,
    payload?.data?.external_url,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim());

  const bioText = candidates[0] || '';
  for (const c of candidates) {
    if (matchesBioCode(c, expectedCode)) return { bioText: c, matched: true };
  }
  try {
    const fullJson = JSON.stringify(payload).replace(/\\n|\\r|\\t/g, ' ').replace(/\\u002d/gi, '-');
    if (matchesBioCode(fullJson, expectedCode)) return { bioText, matched: true };
  } catch {
    // ignore
  }
  return { bioText, matched: false };
}

function extractIgEngagement(payload: any, followerCount: number) {
  const rawPostCount =
    payload?.media_count ??
    payload?.posts_count ??
    payload?.edge_owner_to_timeline_media?.count ??
    payload?.user?.media_count ??
    payload?.data?.media_count ??
    payload?.data?.user?.media_count;
  const postCount = Number.isFinite(Number(rawPostCount)) && Number(rawPostCount) > 0 ? Math.round(Number(rawPostCount)) : 0;

  const rawEdges =
    payload?.edge_owner_to_timeline_media?.edges ??
    payload?.data?.edge_owner_to_timeline_media?.edges ??
    payload?.data?.user?.edge_owner_to_timeline_media?.edges ??
    payload?.user?.edge_owner_to_timeline_media?.edges ??
    payload?.items ??
    payload?.data?.items ??
    payload?.posts ??
    payload?.data?.posts;

  if (!Array.isArray(rawEdges)) {
    return {
      postCount,
      engagementRate: null as number | null,
      engagementRateLabel: null as string | null,
      postsSampled: 0,
      engagementBasis: 'followers' as const,
      engagementNote: rawPostCount === 0 ? 'Requires 3+ public posts' : 'Profile-only API response (posts unavailable)',
    };
  }

  let validPosts = 0;
  let sumLikes = 0;
  let sumComments = 0;
  for (const entry of rawEdges.slice(0, 12)) {
    const node = entry?.node ?? entry;
    const rawLikes = node?.edge_liked_by?.count ?? node?.edge_media_preview_like?.count ?? node?.like_count ?? node?.likes;
    if (rawLikes === undefined || rawLikes === null || rawLikes === '') continue;
    const likes = Number(rawLikes);
    if (!Number.isFinite(likes) || likes < 0) continue;
    const comments = Number(node?.edge_media_to_comment?.count ?? node?.comment_count ?? node?.comments ?? 0);
    validPosts += 1;
    sumLikes += likes;
    sumComments += Number.isFinite(comments) && comments > 0 ? comments : 0;
  }

  if (validPosts < 3 || !Number.isFinite(followerCount) || followerCount <= 0) {
    return {
      postCount,
      engagementRate: null as number | null,
      engagementRateLabel: null as string | null,
      postsSampled: validPosts,
      engagementBasis: 'followers' as const,
      engagementNote: 'Requires 3+ public posts',
    };
  }

  const rate = Number((((sumLikes + sumComments) / (validPosts * followerCount)) * 100).toFixed(2));
  return {
    postCount,
    engagementRate: rate,
    engagementRateLabel: `${rate}%`,
    postsSampled: validPosts,
    engagementBasis: 'followers' as const,
    engagementNote: undefined,
  };
}

async function persistVerifiedTelemetry(
  uid: string,
  verified: boolean,
  rawFollowers: number,
  engagementRateLabel?: string
) {
  const nowIso = new Date().toISOString();
  const publicRef = db.collection('creator_public').doc(uid);
  const privateRef = db.collection('creator_private').doc(uid);
  const snap = await publicRef.get();
  const existing = snap.exists ? snap.data() || {} : {};

  const updatePayload: Record<string, unknown> = {
    uid,
    isPlatformVerified: verified || Boolean(existing.isPlatformVerified),
    totalFollowers: Math.max(Number(existing.totalFollowers || 0), rawFollowers),
    avgEngagementRate: engagementRateLabel || existing.avgEngagementRate || '',
    handleVerificationStatus: verified || existing.isPlatformVerified ? 'platform_verified' : 'unverified',
    lastSyncedAt: nowIso,
  };

  await Promise.all([
    publicRef.set(updatePayload, { merge: true }),
    privateRef.set({ ...updatePayload, updatedAt: nowIso }, { merge: true }),
  ]);
}

async function requireUid(req: express.Request, res: express.Response): Promise<string | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return null;
  }
  try {
    const decoded = await auth.verifyIdToken(authHeader.split('Bearer ')[1]);
    return decoded.uid;
  } catch (err: any) {
    res.status(401).json({ error: err?.message || 'Invalid Firebase ID token.' });
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    env: {
      firebaseAdmin: Boolean(serviceAccount),
      youtubeKey: Boolean(process.env.YOUTUBE_API_KEY),
      instagramKey: Boolean(process.env.APIFY_TOKEN),
      appUrl: Boolean(process.env.APP_URL),
    },
  });
});

app.post('/api/verify/youtube', async (req, res) => {
  const uid = await requireUid(req, res);
  if (!uid) return;

  const { handle, expectedBioCode, existingPlatform } = req.body || {};
  const nowIso = new Date().toISOString();
  const lookup = extractYouTubeLookup(String(handle || ''));
  if (!lookup.value) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid YouTube @handle or channel ID.' });
  }

  const activeKey = String(process.env.YOUTUBE_API_KEY || '').trim();
  if (!activeKey) {
    return res.status(500).json({ ok: false, error: 'Server YOUTUBE_API_KEY is not configured.' });
  }

  const displayHandle = lookup.type === 'id' ? lookup.value : `@${lookup.value}`;
  const defaultChannelUrl =
    lookup.type === 'id'
      ? `https://www.youtube.com/channel/${lookup.value}`
      : `https://www.youtube.com/@${lookup.value}`;

  try {
    const alreadyLocked = isAlreadyLocked(uid, lookup.lockKey, existingPlatform);

    let apiData = await getCachedApiData('youtube', lookup.lockKey);

    if (!apiData) {
      const queryParam =
        lookup.type === 'id'
          ? `id=${encodeURIComponent(lookup.value)}`
          : `forHandle=${encodeURIComponent(lookup.value)}`;

      const chRes = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&${queryParam}&key=${encodeURIComponent(activeKey)}`
      );
      const chData: any = await chRes.json().catch(() => null);
      if (!chRes.ok || !chData?.items?.length) {
        return res.json({
          ok: false,
          verified: false,
          platform: 'youtube',
          handle: displayHandle,
          channelUrl: defaultChannelUrl,
          followers: '0',
          lastSyncedAt: nowIso,
          error: chData?.error?.message || `No YouTube channel found for ${displayHandle}.`,
        });
      }

      const ch = chData.items[0];
      const uploadsPlaylistId = String(ch?.contentDetails?.relatedPlaylists?.uploads || '').trim();

      let totalViews = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let sampled = 0;

      if (uploadsPlaylistId) {
        const plRes = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=10&playlistId=${encodeURIComponent(uploadsPlaylistId)}&key=${encodeURIComponent(activeKey)}`
        );
        const plData: any = await plRes.json().catch(() => null);
        const ids: string[] = Array.isArray(plData?.items)
          ? plData.items.map((i: any) => String(i?.contentDetails?.videoId || '').trim()).filter(Boolean).slice(0, 10)
          : [];
        if (plRes.ok && ids.length > 0) {
          const vidRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(ids.join(','))}&key=${encodeURIComponent(activeKey)}`
          );
          const vidData: any = await vidRes.json().catch(() => null);
          if (vidRes.ok && Array.isArray(vidData?.items)) {
            for (const item of vidData.items) {
              const v = Number(item?.statistics?.viewCount);
              if (!Number.isFinite(v) || v < 0) continue;
              sampled += 1;
              totalViews += v;
              totalLikes += Math.max(0, Number(item?.statistics?.likeCount || 0));
              totalComments += Math.max(0, Number(item?.statistics?.commentCount || 0));
            }
          }
        }
      }

      apiData = {
        ch,
        sampled,
        totalViews,
        totalLikes,
        totalComments,
      };

      await setCachedApiData('youtube', lookup.lockKey, apiData);
    }

    const { ch, sampled, totalViews, totalLikes, totalComments } = apiData;

    const hiddenSubscriberCount = Boolean(ch?.statistics?.hiddenSubscriberCount);
    const subscribers = hiddenSubscriberCount ? null : Math.max(0, Number(ch?.statistics?.subscriberCount || 0));
    const viewCount = Number(ch?.statistics?.viewCount || 0);
    const videoCount = Number(ch?.statistics?.videoCount || 0);
    const description = String(ch?.snippet?.description || '');
    const localizedDesc = String(ch?.snippet?.localized?.description || '');
    const fullDesc = [description, localizedDesc].filter(Boolean).join('\n');

    const avgViewsNum = sampled > 0 ? Math.round(totalViews / sampled) : 0;
    const engagementRate =
      sampled > 0 && totalViews > 0 ? Number((((totalLikes + totalComments) / totalViews) * 100).toFixed(2)) : null;

    const isVerified = alreadyLocked || matchesBioCode(fullDesc, String(expectedBioCode || ''));
    const verifiedAt = alreadyLocked ? String(existingPlatform?.verifiedAt || nowIso) : isVerified ? nowIso : '';

    if (isVerified) {
      await persistVerifiedTelemetry(
        uid,
        true,
        subscribers ?? 0,
        engagementRate !== null ? `${engagementRate}%` : undefined
      );
    }

    const customUrlHandle = String(ch?.snippet?.customUrl || '').trim();
    const resolvedHandle =
      lookup.type === 'handle'
        ? `@${lookup.value}`
        : customUrlHandle
        ? customUrlHandle.startsWith('@')
          ? customUrlHandle
          : `@${customUrlHandle}`
        : lookup.value;

    return res.json({
      ok: true,
      verified: isVerified,
      alreadyLocked,
      platform: 'youtube',
      handle: resolvedHandle,
      channelUrl: defaultChannelUrl,
      followers: hiddenSubscriberCount ? 'Hidden' : formatCount(subscribers ?? 0),
      subscribers,
      hiddenSubscriberCount,
      avgViews: formatCount(avgViewsNum),
      reachOrViews: formatCount(viewCount),
      engagement: engagementRate !== null ? `${engagementRate}%` : undefined,
      engagementRate,
      postsSampled: sampled,
      engagementBasis: 'views',
      engagementNote: sampled === 0 ? 'No public uploads yet' : undefined,
      channelTitle: String(ch?.snippet?.title || lookup.value),
      videoCount,
      detectedBio: description,
      verificationMethod: isVerified ? 'youtube_api_biocode' : 'youtube_api_unverified',
      ownershipStatus: isVerified ? 'ownership_verified' : 'public_stats',
      verifiedHandle: isVerified ? lookup.lockKey : '',
      verifiedUid: isVerified ? uid : '',
      verifiedAt,
      lastSyncedAt: nowIso,
    });
  } catch (error: any) {
    console.error('Verify YouTube error:', error);
    return res.status(500).json({ ok: false, error: error?.message || 'YouTube verification failed.' });
  }
});

app.post('/api/verify/instagram', async (req, res) => {
  const uid = await requireUid(req, res);
  if (!uid) return;

  const { handle, expectedBioCode, existingPlatform } = req.body || {};
  const nowIso = new Date().toISOString();
  const cleanHandle = normalizeSlug(String(handle || ''));
  if (!cleanHandle) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid Instagram @handle.' });
  }

  const activeKey = String(process.env.APIFY_TOKEN || '').trim();
  if (!activeKey) {
    return res.status(500).json({ ok: false, error: 'Server APIFY_TOKEN is not configured.' });
  }

  const defaultUrl = `https://www.instagram.com/${cleanHandle}`;
  try {
    const alreadyLocked = isAlreadyLocked(uid, cleanHandle, existingPlatform);
    let apiData = await getCachedApiData('instagram', cleanHandle);

    if (!apiData) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      let r: Response;
      let json: any = null;
      try {
        r = await fetch('https://api.apify.com/v2/actors/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=45', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ usernames: [cleanHandle] }),
          signal: controller.signal,
        });
        json = await r.json().catch(() => null);
      } finally {
        clearTimeout(timer);
      }

      if (r.status === 402 || r.status === 429) {
        return res.json({
          ok: false,
          verified: false,
          platform: 'instagram',
          handle: `@${cleanHandle}`,
          channelUrl: defaultUrl,
          followers: '0',
          lastSyncedAt: nowIso,
          error: 'Instagram verification is temporarily unavailable due to provider quota. Please try again later.',
        });
      }

      if (!r.ok || !Array.isArray(json) || json.length === 0) {
        const isPrivate = !!(json && (json[0]?.isPrivate || json[0]?.private));
        return res.json({
          ok: false,
          verified: false,
          platform: 'instagram',
          handle: `@${cleanHandle}`,
          channelUrl: defaultUrl,
          followers: '0',
          lastSyncedAt: nowIso,
          error: isPrivate
            ? `Instagram account @${cleanHandle} is private and cannot be verified.`
            : `Instagram handle @${cleanHandle} not found or returned empty profile.`,
        });
      }

      apiData = { data: json[0] };
      await setCachedApiData('instagram', cleanHandle, apiData, 72);
    }

    const data = apiData.data;
    const liveFollowers = Number(data?.followersCount ?? 0);
    const isValidProfile = Boolean(data && (data?.username || data?.fullName || data?.biography !== undefined || liveFollowers > 0));

    // Engagement from latestPosts
    const posts: any[] = Array.isArray(data?.latestPosts) ? data.latestPosts : [];
    let sumLikes = 0;
    let sumComments = 0;
    let sumViews = 0;
    let validPosts = 0;
    for (const p of posts) {
      const likes = Number(p?.likesCount ?? 0);
      const comments = Number(p?.commentsCount ?? 0);
      const views = Number(p?.videoViewCount ?? 0);
      if (!Number.isFinite(likes) && !Number.isFinite(comments)) continue;
      validPosts += 1;
      if (Number.isFinite(likes) && likes >= 0) sumLikes += likes;
      if (Number.isFinite(comments) && comments >= 0) sumComments += comments;
      if (Number.isFinite(views) && views >= 0) sumViews += views;
    }
    const engagementRate =
      validPosts > 0 && liveFollowers > 0
        ? Number((((sumLikes + sumComments) / (validPosts * liveFollowers)) * 100).toFixed(2))
        : null;

    const bestStats = {
      postCount: posts.length,
      engagementRate,
      engagementRateLabel: engagementRate !== null ? `${engagementRate}%` : null,
      postsSampled: validPosts,
      engagementBasis: 'followers' as const,
      engagementNote: posts.length === 0 ? 'No public posts yet' : validPosts < 3 ? 'Requires 3+ public posts' : undefined,
    };

    const scanA = extractIgBio({ biography: data?.biography }, String(expectedBioCode || ''));
    const detectedBio = String(data?.biography || '');
    const codeMatched = alreadyLocked || scanA.matched || matchesBioCode(detectedBio, String(expectedBioCode || ''));

    if (!isValidProfile) {
      return res.json({
        ok: false,
        verified: false,
        platform: 'instagram',
        handle: `@${cleanHandle}`,
        channelUrl: defaultUrl,
        followers: '0',
        lastSyncedAt: nowIso,
        error: `Instagram handle @${cleanHandle} not found or returned empty profile.`,
      });
    }

    const verifiedAt = alreadyLocked ? String(existingPlatform?.verifiedAt || nowIso) : codeMatched ? nowIso : '';
    if (codeMatched) {
      await persistVerifiedTelemetry(uid, true, liveFollowers, bestStats.engagementRateLabel ?? undefined);
    }

    return res.json({
      ok: true,
      verified: codeMatched,
      alreadyLocked,
      platform: 'instagram',
      handle: `@${cleanHandle}`,
      channelUrl: defaultUrl,
      followers: formatCount(liveFollowers),
      engagement: bestStats.engagementRateLabel ?? undefined,
      engagementRate: bestStats.engagementRate,
      postsSampled: bestStats.postsSampled,
      engagementBasis: bestStats.engagementBasis,
      engagementNote: bestStats.engagementNote,
      videoCount: bestStats.postCount,
      detectedBio,
      verificationMethod: codeMatched ? 'instagram_api_biocode' : 'instagram_api_unverified',
      ownershipStatus: codeMatched ? 'ownership_verified' : 'public_stats',
      verifiedHandle: codeMatched ? cleanHandle : '',
      verifiedUid: codeMatched ? uid : '',
      verifiedAt,
      lastSyncedAt: nowIso,
    });
  } catch (error: any) {
    console.error('Verify Instagram error:', error);
    const msg = error?.name === 'AbortError' ? 'Instagram verification timed out. Please try again.' : 'Instagram verification failed. Please try again later.';
    return res.status(500).json({ ok: false, error: msg });
  }
});

app.post('/api/verify/discord', async (req, res) => {
  const uid = await requireUid(req, res);
  if (!uid) return;

  const { inviteCodeOrUrl, expectedBioCode, existingPlatform } = req.body || {};
  const nowIso = new Date().toISOString();
  const cleanCode = String(inviteCodeOrUrl || '')
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?(discord\.gg\/|discord\.com\/invite\/)/i, '')
    .split(/[?#/\s]/)[0];

  if (!cleanCode) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid Discord invite link or code.' });
  }

  try {
    const cleanLower = cleanCode.toLowerCase();
    const alreadyLocked = isAlreadyLocked(uid, cleanLower, existingPlatform);
    const response = await fetch(`https://discord.com/api/v9/invites/${encodeURIComponent(cleanCode)}?with_counts=true`);
    const data: any = await response.json().catch(() => null);
    if (!response.ok || !data?.guild?.id) {
      return res.json({
        ok: false,
        verified: false,
        platform: 'discord',
        handle: cleanCode,
        channelUrl: `https://discord.gg/${cleanCode}`,
        followers: '0',
        lastSyncedAt: nowIso,
        error: data?.message || `Invalid or expired Discord invite code (${cleanCode}).`,
      });
    }

    const serverName = String(data?.guild?.name ?? '');
    const guildDescription = String(data?.guild?.description ?? '');
    const totalMembers = Number(data?.approximate_member_count ?? 0);
    const onlineMembers = Number(data?.approximate_presence_count ?? 0);
    const activeRate = totalMembers > 0 ? Number(((onlineMembers / totalMembers) * 100).toFixed(1)) : 0;
    const isVerified =
      alreadyLocked ||
      matchesBioCode(serverName, String(expectedBioCode || '')) ||
      matchesBioCode(guildDescription, String(expectedBioCode || ''));

    const verifiedAt = alreadyLocked ? String(existingPlatform?.verifiedAt || nowIso) : isVerified ? nowIso : '';
    if (isVerified) {
      await persistVerifiedTelemetry(uid, true, totalMembers);
    }

    return res.json({
      ok: true,
      verified: isVerified,
      alreadyLocked,
      platform: 'discord',
      handle: cleanCode,
      channelUrl: `https://discord.gg/${cleanCode}`,
      followers: formatCount(totalMembers),
      reachOrViews: `${onlineMembers.toLocaleString()} Online`,
      avgViews: `${onlineMembers.toLocaleString()} Online`,
      activeRate,
      engagementBasis: 'active_online',
      serverName: serverName || cleanCode,
      guildDescription,
      serverIconUrl:
        data?.guild?.id && data?.guild?.icon
          ? `https://cdn.discordapp.com/icons/${data.guild.id}/${data.guild.icon}.png`
          : '',
      totalMembers,
      onlineMembers,
      detectedBio: `${serverName} ${guildDescription}`.trim(),
      verificationMethod: isVerified ? 'discord_api_biocode' : 'discord_api_unverified',
      ownershipStatus: isVerified ? 'ownership_verified' : 'public_stats',
      verifiedHandle: isVerified ? cleanLower : '',
      verifiedUid: isVerified ? uid : '',
      verifiedAt,
      lastSyncedAt: nowIso,
    });
  } catch (error: any) {
    console.error('Verify Discord error:', error);
    return res.status(500).json({ ok: false, error: error?.message || 'Discord verification failed.' });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.creatorUid || !body.brandName || !body.brandEmail) {
      return res.status(400).json({ error: 'creatorUid, brandName, and brandEmail are required.' });
    }
    const nowIso = new Date().toISOString();
    const docRef = await db.collection('inquiries').add({
      ...body,
      status: 'new',
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return res.status(201).json({ ok: true, id: docRef.id });
  } catch (error: any) {
    console.error('Create inquiry error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to submit inquiry.' });
  }
});

app.post('/api/disconnect-platform', async (req, res) => {
  const uid = await requireUid(req, res);
  if (!uid) return;
  try {
    const { platform } = req.body;
    if (!platform) return res.status(400).json({ error: 'Platform is required.' });
    const creatorRef = db.collection('creator_public').doc(uid);
    const snap = await creatorRef.get();
    if (!snap.exists) return res.status(404).json({ error: 'Creator profile not found.' });
    const updatedPlatforms = (snap.data()?.platforms || []).filter((p: any) => p.platform !== platform);
    const totalReach = updatedPlatforms.reduce((sum: number, p: any) => sum + (Number(p.rawFollowers) || 0), 0);
    await creatorRef.update({ platforms: updatedPlatforms, totalReach, lastSyncedAt: new Date().toISOString() });
    return res.json({ success: true, totalReach });
  } catch (error: any) {
    console.error('Disconnect platform error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to disconnect platform.' });
  }
});

app.use('/api', (req, res) => {
  return res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Express error handler:', err?.stack || err);
  return res.status(err?.status || err?.statusCode || 500).json({ error: err?.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3001;
if (!process.env.VERCEL) {
  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Kredo Server running on http://localhost:${PORT}`);
  });
}