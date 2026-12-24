import { auth } from './firebase';
import { generate8CharBioCode } from './readinessScore';

export { generate8CharBioCode };

const RAPIDAPI_IG_HOST = 'instagram-scraper-stable-api.p.rapidapi.com';
const RAPIDAPI_IG_BASIC_ENDPOINT = `https://${RAPIDAPI_IG_HOST}/ig_get_fb_profile.php`;
const RAPIDAPI_IG_V2_ENDPOINT = `https://${RAPIDAPI_IG_HOST}/ig_get_fb_profile_v2.php`;

export function formatVerificationMetricCount(num: number | string | undefined | null): string {
  const parsed = Number(num ?? 0);
  if (!Number.isFinite(parsed) || parsed <= 0) return '0';
  const rounded = Math.round(parsed);
  if (rounded >= 1_000_000) return `${(rounded / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (rounded >= 1_000) return `${(rounded / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(rounded);
}

export function normalizePlatformSlug(raw: string): string {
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
  return firstSegment
    .replace(/^@+/, '')
    .replace(/\s+/g, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

export function normalizeDiscordInviteCode(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const stripped = trimmed
    .replace(/^(https?:\/\/)?(www\.)?(discord\.gg\/|discord\.com\/invite\/)/i, '')
    .split(/[?#]/)[0]
    .replace(/^\/+/, '')
    .split('/')[0] || '';
  return stripped.replace(/^@+/, '').replace(/\s+/g, '');
}

/**
 * Checks whether raw bio/description text contains the exact 8-character Bio-Code
 * using NFKC Unicode normalization, case-insensitive matching, multiline/stray
 * whitespace collapse, and zero-width character stripping.
 */
export function matchesCreatorBioCode(rawText: string | null | undefined, expectedBioCode: string): boolean {
  const expectedCode = (expectedBioCode || '').trim().toUpperCase();
  if (!expectedCode || !/^KR-[A-Z0-9]{8}$/.test(expectedCode)) {
    return false;
  }
  if (!rawText || typeof rawText !== 'string') {
    return false;
  }
  const expectedSuffix = expectedCode.slice(3);
  const normalizedBio = rawText
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\r\n\t\u00A0]+/g, ' ')
    .toUpperCase();

  if (normalizedBio.includes(expectedCode)) {
    return true;
  }

  const regex = /KR[-\s_]?([A-Z0-9]{8})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalizedBio)) !== null) {
    if (match[1] === expectedSuffix) {
      return true;
    }
  }

  // Fallback for stray spaces inside or around the hyphen/code (e.g. "KR- ABCD 1234")
  const compactBio = normalizedBio.replace(/\s+/g, '');
  if (compactBio.includes(expectedCode) || compactBio.includes(`KR${expectedSuffix}`)) {
    return true;
  }

  return false;
}

/**
 * Checks whether a UID + platform + handle is already v2-verified so live stats
 * can be refreshed even after the creator removes the temporary Bio-Code from their bio.
 */
export function isHandleAlreadyLockedVerified(
  platformId: string,
  cleanHandleSlug: string,
  platObj?: Record<string, any> | null,
  explicitUid?: string
): boolean {
  const uid = explicitUid || auth.currentUser?.uid || '';
  if (!uid || !cleanHandleSlug) return false;
  const norm = normalizePlatformSlug(cleanHandleSlug);
  if (!norm) return false;

  if (
    platObj &&
    platObj.verificationVersion === 2 &&
    platObj.verifiedUid === uid &&
    String(platObj.verifiedHandle || '').toLowerCase().trim() === norm &&
    (platObj.isVerified === true ||
      platObj.ownershipStatus === 'ownership_verified' ||
      platObj.verificationState === 'ownership_verified')
  ) {
    return true;
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`kitfolio_verified_handle_${uid}_${platformId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          parsed.verificationVersion === 2 &&
          parsed.ownerUid === uid &&
          parsed.verifiedUid === uid &&
          typeof parsed.verifiedHandle === 'string' &&
          parsed.verifiedHandle.toLowerCase().trim() === norm
        ) {
          return true;
        }
      }
    } catch {
      // ignore localStorage errors
    }
  }

  return false;
}

/**
 * Persists or clears the UID-scoped v2 verified handle lock in localStorage.
 */
export function persistVerifiedHandleLock(
  platformId: string,
  cleanHandleSlug: string | null,
  explicitUid?: string
): void {
  const uid = explicitUid || auth.currentUser?.uid || '';
  if (typeof window === 'undefined' || !uid) return;
  try {
    const key = `kitfolio_verified_handle_${uid}_${platformId}`;
    if (cleanHandleSlug) {
      const norm = normalizePlatformSlug(cleanHandleSlug);
      window.localStorage.setItem(
        key,
        JSON.stringify({
          ownerUid: uid,
          verifiedUid: uid,
          verifiedHandle: norm,
          verificationVersion: 2,
          verifiedAt: new Date().toISOString(),
        })
      );
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export function extractInstagramBioAndCheckCode(
  payload: any,
  expectedCode: string
): { bioText: string; matched: boolean } {
  const cleanExpected = (expectedCode || '').trim().toUpperCase();
  const isValidExpected = /^KR-[A-Z0-9]{8}$/.test(cleanExpected);

  if (!payload || typeof payload !== 'object') {
    return { bioText: '', matched: false };
  }

  const bioLinkNodes = [
    payload?.bio_links,
    payload?.user?.bio_links,
    payload?.user_data?.bio_links,
    payload?.data?.bio_links,
    payload?.data?.user?.bio_links,
    payload?.result?.bio_links,
  ];
  const bioLinkStrings: string[] = [];
  for (const list of bioLinkNodes) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === 'string') {
        bioLinkStrings.push(entry);
      } else if (entry && typeof entry === 'object') {
        if (typeof entry.url === 'string') bioLinkStrings.push(entry.url);
        if (typeof entry.title === 'string') bioLinkStrings.push(entry.title);
      }
    }
  }

  const knownBioCandidates = [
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
    payload?.user_data?.external_url,
    payload?.data?.external_url,
    payload?.data?.user?.external_url,
    payload?.result?.external_url,
    ...bioLinkStrings,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim());

  const bioText = knownBioCandidates[0] || '';
  if (!isValidExpected) {
    return { bioText, matched: false };
  }

  for (const candidate of knownBioCandidates) {
    if (matchesCreatorBioCode(candidate, cleanExpected)) {
      return { bioText: candidate, matched: true };
    }
  }

  try {
    const fullJson = JSON.stringify(payload)
      .replace(/\\n|\\r|\\t/g, ' ')
      .replace(/\\u002d/gi, '-');
    if (fullJson && matchesCreatorBioCode(fullJson, cleanExpected)) {
      return { bioText, matched: true };
    }
  } catch {
    // ignore serialization errors
  }

  return { bioText, matched: false };
}

export function extractInstagramFollowers(payload: any): { count: number; profileExists: boolean } {
  if (!payload || typeof payload !== 'object') {
    return { count: 0, profileExists: false };
  }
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

export interface InstagramEngagementStats {
  postCount: number;
  engagementRate: number | null;
  engagementRateLabel: string | null;
  postsSampled: number;
  engagementBasis: 'followers';
  engagementNote?: string;
}

export interface YouTubeUploadsTelemetry {
  avgViews: number;
  formattedAvgViews: string;
  engagementRate: number | null;
  postsSampled: number;
  engagementBasis: 'views';
  engagementNote?: string;
}

export function extractYouTubeLookup(rawInput: string): {
  type: 'id' | 'handle';
  value: string;
  lockKey: string;
} {
  const trimmed = (rawInput || '').trim();
  const channelPathMatch = trimmed.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]{10,})/i);
  if (channelPathMatch?.[1]) {
    const id = channelPathMatch[1];
    return { type: 'id', value: id, lockKey: id.toLowerCase() };
  }
  const directIdMatch = trimmed.match(/^(UC[A-Za-z0-9_-]{20,})$/);
  if (directIdMatch?.[1]) {
    const id = directIdMatch[1];
    return { type: 'id', value: id, lockKey: id.toLowerCase() };
  }
  const slug = normalizePlatformSlug(trimmed);
  return { type: 'handle', value: slug, lockKey: slug };
}

export function computeYouTubeUploadsTelemetry(videoItems: any[]): YouTubeUploadsTelemetry {
  if (!Array.isArray(videoItems) || videoItems.length === 0) {
    return {
      avgViews: 0,
      formattedAvgViews: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'views',
      engagementNote: 'No public uploads yet',
    };
  }

  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let validCount = 0;

  for (const item of videoItems) {
    const stats = item?.statistics;
    if (!stats || typeof stats !== 'object') continue;
    const rawViews = stats.viewCount;
    if (rawViews === undefined || rawViews === null || rawViews === '') continue;
    const views = Number(rawViews);
    if (!Number.isFinite(views) || views < 0) continue;

    const rawLikes = stats.likeCount;
    const likes =
      rawLikes !== undefined && rawLikes !== null && rawLikes !== '' ? Number(rawLikes) : 0;
    const rawComments = stats.commentCount;
    const comments =
      rawComments !== undefined && rawComments !== null && rawComments !== ''
        ? Number(rawComments)
        : 0;

    validCount += 1;
    totalViews += views;
    totalLikes += Number.isFinite(likes) && likes > 0 ? likes : 0;
    totalComments += Number.isFinite(comments) && comments > 0 ? comments : 0;
  }

  if (validCount === 0) {
    return {
      avgViews: 0,
      formattedAvgViews: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'views',
      engagementNote: 'No public uploads yet',
    };
  }

  const avgViews = Math.round(totalViews / validCount);
  const formattedAvgViews = formatVerificationMetricCount(avgViews);
  const engagementRate =
    totalViews > 0 ? Number((((totalLikes + totalComments) / totalViews) * 100).toFixed(2)) : null;

  return {
    avgViews,
    formattedAvgViews,
    engagementRate,
    postsSampled: validCount,
    engagementBasis: 'views',
    engagementNote: totalViews > 0 ? undefined : 'No public views yet',
  };
}

export function extractInstagramPostAndEngagement(
  payload: any,
  followerCount: number
): InstagramEngagementStats {
  if (!payload || typeof payload !== 'object') {
    return {
      postCount: 0,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Profile-only API response (posts unavailable)',
    };
  }

  const rawPostCount =
    payload?.media_count ??
    payload?.posts_count ??
    payload?.edge_owner_to_timeline_media?.count ??
    payload?.user?.media_count ??
    payload?.user_data?.media_count ??
    payload?.data?.media_count ??
    payload?.data?.user?.media_count ??
    payload?.data?.edge_owner_to_timeline_media?.count ??
    payload?.data?.user?.edge_owner_to_timeline_media?.count ??
    payload?.result?.media_count ??
    undefined;

  const hasExplicitZeroPosts =
    rawPostCount !== undefined && rawPostCount !== null && rawPostCount !== '' && Number(rawPostCount) === 0;

  const postCount =
    rawPostCount !== undefined &&
    rawPostCount !== null &&
    rawPostCount !== '' &&
    Number.isFinite(Number(rawPostCount)) &&
    Number(rawPostCount) > 0
      ? Math.round(Number(rawPostCount))
      : 0;

  const rawEdges =
    payload?.edge_owner_to_timeline_media?.edges ??
    payload?.data?.edge_owner_to_timeline_media?.edges ??
    payload?.data?.user?.edge_owner_to_timeline_media?.edges ??
    payload?.user?.edge_owner_to_timeline_media?.edges ??
    payload?.user_data?.edge_owner_to_timeline_media?.edges ??
    payload?.result?.edge_owner_to_timeline_media?.edges ??
    payload?.items ??
    payload?.data?.items ??
    payload?.user?.items ??
    payload?.posts ??
    payload?.data?.posts ??
    payload?.user?.posts ??
    payload?.recent_posts ??
    payload?.data?.recent_posts ??
    payload?.user?.recent_posts;

  if (hasExplicitZeroPosts) {
    return {
      postCount: 0,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Requires 3+ public posts',
    };
  }

  if (!Array.isArray(rawEdges)) {
    return {
      postCount,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Profile-only API response (posts unavailable)',
    };
  }

  let validPosts = 0;
  let sumLikes = 0;
  let sumComments = 0;

  for (const entry of rawEdges.slice(0, 12)) {
    const node = entry?.node ?? entry;
    if (!node || typeof node !== 'object') continue;
    const rawLikes =
      node?.edge_liked_by?.count ??
      node?.edge_media_preview_like?.count ??
      node?.like_count ??
      node?.likes;

    if (rawLikes === undefined || rawLikes === null || rawLikes === '') continue;
    const likes = Number(rawLikes);
    if (!Number.isFinite(likes) || likes < 0) continue;

    const rawComments =
      node?.edge_media_to_comment?.count ?? node?.comment_count ?? node?.comments ?? 0;
    const commentsNum =
      rawComments !== undefined && rawComments !== null && rawComments !== ''
        ? Number(rawComments)
        : 0;
    const comments = Number.isFinite(commentsNum) && commentsNum >= 0 ? commentsNum : 0;

    validPosts += 1;
    sumLikes += likes;
    sumComments += comments;
  }

  if (validPosts < 3 || !Number.isFinite(followerCount) || followerCount <= 0) {
    return {
      postCount,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: validPosts,
      engagementBasis: 'followers',
      engagementNote: 'Requires 3+ public posts',
    };
  }

  const engagementRate = Number(
    (((sumLikes + sumComments) / (validPosts * followerCount)) * 100).toFixed(2)
  );
  if (!Number.isFinite(engagementRate)) {
    return {
      postCount,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: validPosts,
      engagementBasis: 'followers',
      engagementNote: 'Requires 3+ public posts',
    };
  }

  return {
    postCount,
    engagementRate,
    engagementRateLabel: `${engagementRate}%`,
    postsSampled: validPosts,
    engagementBasis: 'followers',
    engagementNote: undefined,
  };
}

export interface PlatformVerificationResult {
  ok: boolean;
  verified: boolean;
  alreadyLocked?: boolean;
  platform: 'youtube' | 'instagram' | 'discord';
  handle: string;
  channelUrl: string;
  followers: string;
  subscribers?: number | null;
  hiddenSubscriberCount?: boolean;
  engagement?: string;
  engagementRate?: number | null;
  postsSampled?: number;
  engagementBasis?: 'views' | 'followers' | 'active_online';
  engagementNote?: string;
  activeRate?: number;
  avgViews?: string;
  reachOrViews?: string;
  channelTitle?: string;
  videoCount?: number;
  serverName?: string;
  guildDescription?: string;
  serverIconUrl?: string;
  totalMembers?: number;
  onlineMembers?: number;
  detectedBio?: string;
  verificationMethod: string;
  ownershipStatus: 'ownership_verified' | 'public_stats' | 'indeterminate';
  verifiedHandle: string;
  verifiedUid: string;
  verifiedAt: string;
  lastSyncedAt: string;
  error?: string;
}

/**
 * Verifies a YouTube @handle (or UC... channel ID) using the quota-efficient 3-call
 * uploads-playlist route (`channels.list` -> `playlistItems.list` -> `videos.list`)
 * and checks the channel description for the creator's deterministic KR-XXXXXXXX Bio-Code.
 */
export async function verifyYouTubeHandleWithBioCode(params: {
  handle: string;
  expectedBioCode: string;
  apiKey?: string;
  existingPlatform?: Record<string, any> | null;
  uid?: string;
}): Promise<PlatformVerificationResult> {
  const uid = params.uid || auth.currentUser?.uid || '';
  const lookup = extractYouTubeLookup(params.handle);
  const cleanSlug = lookup.value;
  const nowIso = new Date().toISOString();

  if (!cleanSlug) {
    return {
      ok: false,
      verified: false,
      platform: 'youtube',
      handle: '',
      channelUrl: '',
      followers: '0',
      subscribers: null,
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'views',
      verificationMethod: 'youtube_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: 'Please enter a valid YouTube @handle or channel ID.',
    };
  }

  const displayHandle = lookup.type === 'id' ? cleanSlug : `@${cleanSlug}`;
  const defaultChannelUrl =
    lookup.type === 'id'
      ? `https://www.youtube.com/channel/${cleanSlug}`
      : `https://www.youtube.com/@${cleanSlug}`;

  const savedKey =
    typeof window !== 'undefined' && uid
      ? (window.localStorage.getItem(`kitfolio_yt_custom_key_${uid}`) ||
          window.localStorage.getItem('kitfolio_yt_custom_key') ||
          '').trim()
      : '';
  const envKey = String((import.meta as any).env?.VITE_YOUTUBE_API_KEY || '').trim();
  const activeKey = (params.apiKey || '').trim() || savedKey || envKey;

  if (!activeKey) {
    return {
      ok: false,
      verified: false,
      platform: 'youtube',
      handle: displayHandle,
      channelUrl: defaultChannelUrl,
      followers: '0',
      subscribers: null,
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'views',
      verificationMethod: 'youtube_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: 'YouTube Data API v3 key is required. Please enter your YouTube Data API v3 key to verify.',
    };
  }

  const alreadyLocked = isHandleAlreadyLockedVerified('youtube', lookup.lockKey, params.existingPlatform, uid);

  // Call 1: channels.list with part=snippet,statistics,contentDetails
  const channelQueryParam =
    lookup.type === 'id'
      ? `id=${encodeURIComponent(cleanSlug)}`
      : `forHandle=${encodeURIComponent(cleanSlug)}`;
  const channelsUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&${channelQueryParam}&key=${encodeURIComponent(
    activeKey
  )}`;

  const res = await fetch(channelsUrl);
  const data = await res.json().catch(() => null);

  if (!res.ok || !data?.items?.length) {
    return {
      ok: false,
      verified: false,
      platform: 'youtube',
      handle: displayHandle,
      channelUrl: defaultChannelUrl,
      followers: '0',
      subscribers: null,
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'views',
      verificationMethod: 'youtube_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: data?.error?.message || `No YouTube channel found for ${displayHandle}.`,
    };
  }

  const channel = data.items[0];
  const hiddenSubscriberCount = Boolean(channel?.statistics?.hiddenSubscriberCount);
  const rawSubCount = Number(channel?.statistics?.subscriberCount || 0);
  const subscribers = hiddenSubscriberCount
    ? null
    : Number.isFinite(rawSubCount) && rawSubCount >= 0
    ? rawSubCount
    : 0;
  const viewCount = Number(channel?.statistics?.viewCount || 0);
  const videoCount = Number(channel?.statistics?.videoCount || 0);
  const title = String(channel?.snippet?.title || cleanSlug);
  const customUrlHandle = String(channel?.snippet?.customUrl || '').trim();
  const description = String(channel?.snippet?.description || '');
  const localizedDescription = String(channel?.snippet?.localized?.description || '');
  const fullChannelDescription = [description, localizedDescription].filter(Boolean).join('\n');
  const uploadsPlaylistId = String(channel?.contentDetails?.relatedPlaylists?.uploads || '').trim();

  // Call 2 & Call 3: playlistItems.list (max 10) -> videos.list statistics
  let videoItems: any[] = [];
  if (uploadsPlaylistId) {
    try {
      const playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=10&playlistId=${encodeURIComponent(
        uploadsPlaylistId
      )}&key=${encodeURIComponent(activeKey)}`;
      const plRes = await fetch(playlistUrl);
      const plData = await plRes.json().catch(() => null);
      const videoIds: string[] = Array.isArray(plData?.items)
        ? plData.items
            .map((entry: any) => String(entry?.contentDetails?.videoId || '').trim())
            .filter(Boolean)
            .slice(0, 10)
        : [];

      if (plRes.ok && videoIds.length > 0) {
        const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(
          videoIds.join(',')
        )}&key=${encodeURIComponent(activeKey)}`;
        const vidRes = await fetch(videosUrl);
        const vidData = await vidRes.json().catch(() => null);
        if (vidRes.ok && Array.isArray(vidData?.items)) {
          videoItems = vidData.items;
        }
      }
    } catch {
      // Fall back cleanly to 0 sampled uploads if playlistItems/videos fetch fails
      videoItems = [];
    }
  }

  const telemetry = computeYouTubeUploadsTelemetry(videoItems);
  const formattedSubs = hiddenSubscriberCount
    ? 'Hidden'
    : formatVerificationMetricCount(subscribers ?? 0);
  const formattedTotalViews = formatVerificationMetricCount(viewCount);

  const isVerified = alreadyLocked || matchesCreatorBioCode(fullChannelDescription, params.expectedBioCode);
  const verifiedAt = alreadyLocked
    ? String(params.existingPlatform?.verifiedAt || nowIso)
    : isVerified
    ? nowIso
    : '';

  if (isVerified) {
    persistVerifiedHandleLock('youtube', lookup.lockKey, uid);
  } else {
    persistVerifiedHandleLock('youtube', null, uid);
  }

  const resolvedHandle =
    lookup.type === 'handle'
      ? `@${cleanSlug}`
      : customUrlHandle
      ? customUrlHandle.startsWith('@')
        ? customUrlHandle
        : `@${customUrlHandle}`
      : cleanSlug;

  return {
    ok: true,
    verified: isVerified,
    alreadyLocked,
    platform: 'youtube',
    handle: resolvedHandle,
    channelUrl: defaultChannelUrl,
    followers: formattedSubs,
    subscribers,
    hiddenSubscriberCount,
    avgViews: telemetry.formattedAvgViews,
    reachOrViews: formattedTotalViews,
    engagement: telemetry.engagementRate !== null ? `${telemetry.engagementRate}%` : undefined,
    engagementRate: telemetry.engagementRate,
    postsSampled: telemetry.postsSampled,
    engagementBasis: telemetry.engagementBasis,
    engagementNote: telemetry.engagementNote,
    channelTitle: title,
    videoCount,
    detectedBio: description,
    verificationMethod: isVerified ? 'youtube_api_biocode' : 'youtube_api_unverified',
    ownershipStatus: isVerified ? 'ownership_verified' : 'public_stats',
    verifiedHandle: isVerified ? lookup.lockKey : '',
    verifiedUid: isVerified ? uid : '',
    verifiedAt,
    lastSyncedAt: nowIso,
  };
}

/**
 * Verifies an Instagram @handle using the 3-step RapidAPI fallback cascade
 * (ig_get_fb_profile.php basic -> ig_get_fb_profile_v2.php -> full ig_get_fb_profile.php)
 * and scans the returned biography for the creator's deterministic KR-XXXXXXXX Bio-Code.
 */
export async function verifyInstagramHandleWithBioCode(params: {
  handle: string;
  expectedBioCode: string;
  rapidApiKey?: string;
  existingPlatform?: Record<string, any> | null;
  uid?: string;
}): Promise<PlatformVerificationResult> {
  const uid = params.uid || auth.currentUser?.uid || '';
  const cleanHandle = normalizePlatformSlug(params.handle);
  const nowIso = new Date().toISOString();
  const defaultUrl = cleanHandle ? `https://www.instagram.com/${cleanHandle}` : '';

  if (!cleanHandle) {
    return {
      ok: false,
      verified: false,
      platform: 'instagram',
      handle: '',
      channelUrl: '',
      followers: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      verificationMethod: 'instagram_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: 'Please enter a valid Instagram @handle.',
    };
  }

  const localKey =
    typeof window !== 'undefined' && uid
      ? (window.localStorage.getItem(`kitfolio_ig_rapidapi_key_${uid}`) || '').trim()
      : '';
  const envKey = String((import.meta as any).env?.VITE_INSTAGRAM_RAPIDAPI_KEY || '').trim();
  const activeIgKey = (params.rapidApiKey || '').trim() || localKey || envKey;

  if (!activeIgKey) {
    return {
      ok: false,
      verified: false,
      platform: 'instagram',
      handle: `@${cleanHandle}`,
      channelUrl: defaultUrl,
      followers: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      verificationMethod: 'instagram_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: 'Instagram RapidAPI key is required. Please enter your Instagram RapidAPI key to verify.',
    };
  }

  const alreadyLocked = isHandleAlreadyLockedVerified('instagram', cleanHandle, params.existingPlatform, uid);

  // Step A: ig_get_fb_profile.php with data='basic'
  const formA = new FormData();
  formA.append('data', 'basic');
  formA.append('username_or_url', cleanHandle);
  const resA = await fetch(RAPIDAPI_IG_BASIC_ENDPOINT, {
    method: 'POST',
    headers: {
      'x-rapidapi-host': RAPIDAPI_IG_HOST,
      'x-rapidapi-key': activeIgKey,
    },
    body: formA,
  });

  const dataA = await resA.json().catch(() => null);
  if (!resA.ok || resA.status === 429 || resA.status === 403 || !dataA) {
    return {
      ok: false,
      verified: false,
      platform: 'instagram',
      handle: `@${cleanHandle}`,
      channelUrl: defaultUrl,
      followers: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      verificationMethod: 'instagram_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: `API Error ${resA.status || 'Network'}: ${dataA?.message || dataA?.error || 'Could not reach Instagram API.'}`,
    };
  }

  const metricsA = extractInstagramFollowers(dataA);
  let liveFollowers = metricsA.count;
  let isValidProfile = metricsA.profileExists;
  let bestIgStats = extractInstagramPostAndEngagement(dataA, liveFollowers);
  const scanA = extractInstagramBioAndCheckCode(dataA, params.expectedBioCode);
  let detectedBioText = scanA.bioText;
  let codeMatched = alreadyLocked || scanA.matched;

  const mergeBetterIgStats = (candidate: InstagramEngagementStats) => {
    if (bestIgStats.engagementRate === null && candidate.engagementRate !== null) {
      bestIgStats = candidate;
      return;
    }
    if (bestIgStats.postsSampled === 0 && candidate.postsSampled > 0) {
      bestIgStats = candidate;
      return;
    }
    if (bestIgStats.postCount === 0 && candidate.postCount > 0) {
      bestIgStats = candidate;
    }
  };

  // Step B: 1100ms delay -> ig_get_fb_profile_v2.php
  if ((!codeMatched || bestIgStats.engagementRate === null) && isValidProfile) {
    await new Promise((r) => setTimeout(r, 1100));
    try {
      const formB = new FormData();
      formB.append('username_or_url', cleanHandle);
      const resB = await fetch(RAPIDAPI_IG_V2_ENDPOINT, {
        method: 'POST',
        headers: {
          'x-rapidapi-host': RAPIDAPI_IG_HOST,
          'x-rapidapi-key': activeIgKey,
        },
        body: formB,
      });
      if (resB.ok) {
        const dataB = await resB.json().catch(() => null);
        if (dataB) {
          const metricsB = extractInstagramFollowers(dataB);
          if (liveFollowers === 0 && metricsB.count > 0) liveFollowers = metricsB.count;
          if (metricsB.profileExists) isValidProfile = true;
          mergeBetterIgStats(extractInstagramPostAndEngagement(dataB, liveFollowers));
          const scanB = extractInstagramBioAndCheckCode(dataB, params.expectedBioCode);
          if (scanB.bioText) detectedBioText = scanB.bioText;
          if (scanB.matched) codeMatched = true;
        }
      }
    } catch {
      // continue to Step C
    }
  }

  // Step C: 1100ms delay -> ig_get_fb_profile.php full profile
  if ((!codeMatched || bestIgStats.engagementRate === null) && isValidProfile) {
    await new Promise((r) => setTimeout(r, 1100));
    try {
      const formC = new FormData();
      formC.append('username_or_url', cleanHandle);
      const resC = await fetch(RAPIDAPI_IG_BASIC_ENDPOINT, {
        method: 'POST',
        headers: {
          'x-rapidapi-host': RAPIDAPI_IG_HOST,
          'x-rapidapi-key': activeIgKey,
        },
        body: formC,
      });
      if (resC.ok) {
        const dataC = await resC.json().catch(() => null);
        if (dataC) {
          const metricsC = extractInstagramFollowers(dataC);
          if (liveFollowers === 0 && metricsC.count > 0) liveFollowers = metricsC.count;
          if (metricsC.profileExists) isValidProfile = true;
          mergeBetterIgStats(extractInstagramPostAndEngagement(dataC, liveFollowers));
          const scanC = extractInstagramBioAndCheckCode(dataC, params.expectedBioCode);
          if (scanC.bioText) detectedBioText = scanC.bioText;
          if (scanC.matched) codeMatched = true;
        }
      }
    } catch {
      // continue with existing metrics
    }
  }

  if (!isValidProfile) {
    return {
      ok: false,
      verified: false,
      platform: 'instagram',
      handle: `@${cleanHandle}`,
      channelUrl: defaultUrl,
      followers: '0',
      engagementRate: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Profile-only API response (posts unavailable)',
      verificationMethod: 'instagram_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: `Instagram handle @${cleanHandle} not found or returned empty profile.`,
    };
  }

  const verifiedAt = alreadyLocked
    ? String(params.existingPlatform?.verifiedAt || nowIso)
    : codeMatched
    ? nowIso
    : '';

  if (codeMatched) {
    persistVerifiedHandleLock('instagram', cleanHandle, uid);
  } else {
    persistVerifiedHandleLock('instagram', null, uid);
  }

  return {
    ok: true,
    verified: codeMatched,
    alreadyLocked,
    platform: 'instagram',
    handle: `@${cleanHandle}`,
    channelUrl: defaultUrl,
    followers: formatVerificationMetricCount(liveFollowers),
    engagement: bestIgStats.engagementRateLabel ?? undefined,
    engagementRate: bestIgStats.engagementRate,
    postsSampled: bestIgStats.postsSampled,
    engagementBasis: bestIgStats.engagementBasis,
    engagementNote: bestIgStats.engagementNote,
    videoCount: bestIgStats.postCount,
    detectedBio: detectedBioText,
    verificationMethod: codeMatched ? 'instagram_api_biocode' : 'instagram_api_unverified',
    ownershipStatus: codeMatched ? 'ownership_verified' : 'public_stats',
    verifiedHandle: codeMatched ? cleanHandle : '',
    verifiedUid: codeMatched ? uid : '',
    verifiedAt,
    lastSyncedAt: nowIso,
  };
}

/**
 * Verifies a Discord server invite code via Discord API v9 (`?with_counts=true`)
 * and scans guild name/description for the creator's deterministic KR-XXXXXXXX Bio-Code.
 */
export async function verifyDiscordInviteWithBioCode(params: {
  inviteCodeOrUrl: string;
  expectedBioCode: string;
  existingPlatform?: Record<string, any> | null;
  uid?: string;
}): Promise<PlatformVerificationResult> {
  const uid = params.uid || auth.currentUser?.uid || '';
  const cleanCode = (params.inviteCodeOrUrl || '')
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?(discord\.gg\/|discord\.com\/invite\/)/i, '')
    .split(/[?#/\s]/)[0];
  const cleanCodeLower = cleanCode.toLowerCase();
  const nowIso = new Date().toISOString();

  if (!cleanCode) {
    return {
      ok: false,
      verified: false,
      platform: 'discord',
      handle: '',
      channelUrl: '',
      followers: '0',
      activeRate: 0,
      engagementBasis: 'active_online',
      verificationMethod: 'discord_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: 'Please enter a valid Discord invite link or code.',
    };
  }

  const alreadyLocked = isHandleAlreadyLockedVerified('discord', cleanCodeLower, params.existingPlatform, uid);
  const endpoint = `https://discord.com/api/v9/invites/${encodeURIComponent(cleanCode)}?with_counts=true`;
  const response = await fetch(endpoint);
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.guild?.id) {
    return {
      ok: false,
      verified: false,
      platform: 'discord',
      handle: cleanCode,
      channelUrl: `https://discord.gg/${cleanCode}`,
      followers: '0',
      activeRate: 0,
      engagementBasis: 'active_online',
      verificationMethod: 'discord_api_unverified',
      ownershipStatus: 'indeterminate',
      verifiedHandle: '',
      verifiedUid: '',
      verifiedAt: '',
      lastSyncedAt: nowIso,
      error: data?.message || `Invalid or expired Discord invite code (${cleanCode}).`,
    };
  }

  const serverName = String(data?.guild?.name ?? '');
  const guildDescription = String(data?.guild?.description ?? '');
  const totalMembers = Number(data?.approximate_member_count ?? 0);
  const onlineMembers = Number(data?.approximate_presence_count ?? 0);
  const activeRate =
    totalMembers > 0 ? Number(((onlineMembers / totalMembers) * 100).toFixed(1)) : 0;
  const serverIconUrl =
    data?.guild?.id && data?.guild?.icon
      ? `https://cdn.discordapp.com/icons/${data.guild.id}/${data.guild.icon}.png`
      : '';

  const isVerified =
    alreadyLocked ||
    matchesCreatorBioCode(serverName, params.expectedBioCode) ||
    matchesCreatorBioCode(guildDescription, params.expectedBioCode);

  const verifiedAt = alreadyLocked
    ? String(params.existingPlatform?.verifiedAt || nowIso)
    : isVerified
    ? nowIso
    : '';

  if (isVerified) {
    persistVerifiedHandleLock('discord', cleanCodeLower, uid);
  } else {
    persistVerifiedHandleLock('discord', null, uid);
  }

  return {
    ok: true,
    verified: isVerified,
    alreadyLocked,
    platform: 'discord',
    handle: cleanCode,
    channelUrl: `https://discord.gg/${cleanCode}`,
    followers: formatVerificationMetricCount(totalMembers),
    reachOrViews: `${onlineMembers.toLocaleString()} Online`,
    avgViews: `${onlineMembers.toLocaleString()} Online`,
    activeRate,
    engagementBasis: 'active_online',
    serverName: serverName || cleanCode,
    guildDescription,
    serverIconUrl,
    totalMembers,
    onlineMembers,
    detectedBio: `${serverName} ${guildDescription}`.trim(),
    verificationMethod: isVerified ? 'discord_api_biocode' : 'discord_api_unverified',
    ownershipStatus: isVerified ? 'ownership_verified' : 'public_stats',
    verifiedHandle: isVerified ? cleanCodeLower : '',
    verifiedUid: isVerified ? uid : '',
    verifiedAt,
    lastSyncedAt: nowIso,
  };
}
