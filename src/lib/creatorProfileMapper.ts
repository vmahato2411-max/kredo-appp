import {
  formatVerificationMetricCount,
  generate8CharBioCode,
  normalizePlatformSlug,
} from './bioCodeVerification';
import { formatSocialChannelUrl } from './readinessScore';
import type { PortfolioItem, ServicePackage } from '../types';
import type {
  AudienceAgeGroup,
  AudienceLocation,
  CaseStudy,
  CreatorProfile,
  PlatformConnection,
  PlatformKind,
  RatePackage,
} from '../types/kredo';
import { looksLikeFirebaseUid, normalizeKfBioCode } from '../utils/kredoUiState';

export function sanitizeSlug(raw: string, fallbackUid: string, fallbackNameOrEmail?: string): string {
  const candidate = looksLikeFirebaseUid(raw, fallbackUid) ? fallbackNameOrEmail || '' : raw;
  const cleaned = candidate
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (cleaned.length >= 2) return cleaned;
  return 'kredo-creator';
}

export function sanitizeHandle(raw: string, fallbackSlug: string, fallbackUid?: string): string {
  const candidate = looksLikeFirebaseUid(raw, fallbackUid) ? fallbackSlug : raw;
  const cleaned = candidate
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 48);
  if (cleaned.length >= 1) return `@${cleaned}`;
  return `@${fallbackSlug.slice(0, 48)}`;
}

export function formatRelativeTime(isoOrDate: unknown): string {
  if (typeof isoOrDate !== 'string' || !isoOrDate) return 'Just now';
  const parsed = Date.parse(isoOrDate);
  if (Number.isNaN(parsed)) return isoOrDate;
  const diffMins = Math.max(0, Math.floor((Date.now() - parsed) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
}

export function parseCompactCount(val?: string): number {
  if (!val) return 0;
  const cleaned = val.trim().toUpperCase().replace(/,/g, '');
  const match = cleaned.match(/^([\d.]+)\s*([KMB])?/);
  if (!match) return 0;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return 0;
  const suffix = match[2];
  if (suffix === 'B') return Math.round(num * 1_000_000_000);
  if (suffix === 'M') return Math.round(num * 1_000_000);
  if (suffix === 'K') return Math.round(num * 1_000);
  return Math.round(num);
}

export function computeTotalReachLabel(channels: PlatformConnection[], fallback = '0'): string {
  const total = channels
    .filter((ch) => ch.verified)
    .reduce((sum, ch) => sum + parseCompactCount(ch.metric1Value), 0);
  if (total <= 0) return fallback || '0';
  return formatVerificationMetricCount(total);
}

export function computeVerifiedAvgEngagement(channels: PlatformConnection[]): string {
  const ig = channels.find(
    (c) =>
      c.platform === 'instagram' &&
      c.verified &&
      typeof c.engagementRate === 'number' &&
      Number.isFinite(c.engagementRate)
  );
  if (ig && typeof ig.engagementRate === 'number') {
    return `${ig.engagementRate}%`;
  }
  const yt = channels.find(
    (c) =>
      c.platform === 'youtube' &&
      c.verified &&
      typeof c.engagementRate === 'number' &&
      Number.isFinite(c.engagementRate)
  );
  if (yt && typeof yt.engagementRate === 'number') {
    return `${yt.engagementRate}%`;
  }
  return '—';
}

export function defaultChannelsFor(
  slug: string,
  youtubeHandle?: string,
  instagramHandle?: string,
  discordServer?: string
): PlatformConnection[] {
  const ytSlug = youtubeHandle ? normalizePlatformSlug(youtubeHandle) : '';
  const igSlug = instagramHandle ? normalizePlatformSlug(instagramHandle) : '';
  const dcSlug = discordServer ? normalizePlatformSlug(discordServer) : '';

  return [
    {
      id: `yt-${slug}`,
      platform: 'youtube',
      name: 'YouTube',
      handle: ytSlug ? `@${ytSlug}` : '',
      channelUrl: ytSlug ? `https://www.youtube.com/@${ytSlug}` : '',
      labelHandleField: 'CHANNEL HANDLE',
      metric1Label: 'SUBSCRIBERS',
      metric1Value: '0',
      metric2Label: 'AVG VIEWS',
      metric2Value: '0',
      footerLabel: 'API + Bio-Code Verified',
      verified: false,
      ownershipStatus: 'unverified',
    },
    {
      id: `ig-${slug}`,
      platform: 'instagram',
      name: 'Instagram',
      handle: igSlug ? `@${igSlug}` : '',
      channelUrl: igSlug ? `https://www.instagram.com/${igSlug}` : '',
      labelHandleField: 'CREATOR HANDLE',
      metric1Label: 'FOLLOWERS',
      metric1Value: '0',
      metric2Label: 'ENG. RATE',
      metric2Value: '0%',
      footerLabel: 'API + Bio-Code Verified',
      verified: false,
      ownershipStatus: 'unverified',
    },
    {
      id: `dc-${slug}`,
      platform: 'discord',
      name: 'Discord',
      handle: dcSlug || '',
      channelUrl: dcSlug ? `https://discord.gg/${dcSlug}` : '',
      labelHandleField: 'SERVER INVITE CODE',
      metric1Label: 'MEMBERS',
      metric1Value: '0',
      metric2Label: 'ONLINE NOW',
      metric2Value: '0',
      footerLabel: 'Discord API v9 Verified',
      verified: false,
      ownershipStatus: 'unverified',
    },
  ];
}

export function mapPlatformToChannel(item: Record<string, unknown>, slug: string): PlatformConnection {
  const rawPlat = String(item.platform || item.id || item.name || 'youtube').toLowerCase();
  const platform: PlatformKind = rawPlat.includes('instagram')
    ? 'instagram'
    : rawPlat.includes('discord')
    ? 'discord'
    : 'youtube';

  const isVerified = Boolean(
    item.verified ||
      item.isVerified ||
      item.isPlatformVerified ||
      item.bioCodeVerified ||
      item.ownershipStatus === 'ownership_verified' ||
      item.verificationState === 'ownership_verified'
  );

  const rawHandle = String(item.handle || item.inviteCode || '');
  // Purge leftover legacy pre-launch placeholder handles if unverified
  const isLegacyDummyHandle =
    !isVerified && normalizePlatformSlug(rawHandle) === 'alexmorgan';
  const handle = isLegacyDummyHandle ? '' : rawHandle;

  const hiddenSubscriberCount = Boolean(item.hiddenSubscriberCount);
  const m1Default = !isVerified
    ? '0'
    : hiddenSubscriberCount
    ? 'Hidden'
    : String(item.metric1Value || item.followers || item.subscribers || '0');

  let parsedEr: number | null = null;
  if (isVerified) {
    if (item.engagementRate === null) {
      parsedEr = null;
    } else if (typeof item.engagementRate === 'number' && Number.isFinite(item.engagementRate)) {
      parsedEr = item.engagementRate;
    } else if (typeof item.engagement === 'string') {
      const stripped = Number(item.engagement.replace('%', '').trim());
      if (Number.isFinite(stripped) && stripped > 0) {
        parsedEr = stripped;
      }
    } else if (platform === 'instagram' && typeof item.metric2Value === 'string') {
      const stripped = Number(item.metric2Value.replace('%', '').trim());
      if (Number.isFinite(stripped) && stripped > 0) {
        parsedEr = stripped;
      }
    }
  }

  const m2Default = !isVerified
    ? '—'
    : platform === 'instagram'
    ? parsedEr !== null
      ? `${parsedEr}%`
      : '—'
    : platform === 'discord'
    ? String(
        item.metric2Value ||
          item.reachOrViews ||
          item.avgViews ||
          (item.onlineMembers ? `${Number(item.onlineMembers).toLocaleString()} Online` : '0')
      )
    : String(item.metric2Value || item.avgViews || item.reachOrViews || item.reach || '0');

  const totalMembers = typeof item.totalMembers === 'number' ? item.totalMembers : undefined;
  const onlineMembers = typeof item.onlineMembers === 'number' ? item.onlineMembers : undefined;
  const activeRate = !isVerified
    ? undefined
    : typeof item.activeRate === 'number' && Number.isFinite(item.activeRate)
    ? item.activeRate
    : totalMembers && totalMembers > 0 && typeof onlineMembers === 'number'
    ? Number(((onlineMembers / totalMembers) * 100).toFixed(1))
    : undefined;

  const rawUrl = String(item.channelUrl || item.url || '');
  const channelUrl = isLegacyDummyHandle
    ? ''
    : rawUrl || (handle ? formatSocialChannelUrl(platform, handle) : '');

  return {
    id: String(item.id || `${platform}-${slug}`),
    platform,
    name: platform === 'youtube' ? 'YouTube' : platform === 'instagram' ? 'Instagram' : 'Discord',
    handle,
    channelUrl,
    labelHandleField:
      platform === 'youtube'
        ? 'CHANNEL HANDLE'
        : platform === 'instagram'
        ? 'CREATOR HANDLE'
        : 'SERVER INVITE CODE',
    metric1Label:
      platform === 'youtube' ? 'SUBSCRIBERS' : platform === 'instagram' ? 'FOLLOWERS' : 'MEMBERS',
    metric1Value: m1Default,
    metric2Label:
      platform === 'youtube' ? 'AVG VIEWS' : platform === 'instagram' ? 'ENG. RATE' : 'ONLINE NOW',
    metric2Value: m2Default,
    footerLabel:
      platform === 'discord' ? 'Discord API v9 Verified' : 'API + Bio-Code Verified',
    verified: isVerified,
    verifiedAt: item.verifiedAt ? String(item.verifiedAt) : undefined,
    verifiedHandle: item.verifiedHandle ? String(item.verifiedHandle) : undefined,
    verifiedUid: item.verifiedUid ? String(item.verifiedUid) : undefined,
    verificationVersion:
      typeof item.verificationVersion === 'number' ? item.verificationVersion : undefined,
    verificationMethod: item.verificationMethod ? String(item.verificationMethod) : undefined,
    ownershipStatus: item.ownershipStatus ? String(item.ownershipStatus) : undefined,
    lastSyncedAt: item.lastSyncedAt ? String(item.lastSyncedAt) : undefined,
    channelTitle: item.channelTitle ? String(item.channelTitle) : undefined,
    videoCount: typeof item.videoCount === 'number' ? item.videoCount : undefined,
    serverName: item.serverName ? String(item.serverName) : undefined,
    guildDescription: item.guildDescription ? String(item.guildDescription) : undefined,
    serverIconUrl: item.serverIconUrl ? String(item.serverIconUrl) : undefined,
    totalMembers,
    onlineMembers,
    subscribers:
      isVerified && item.subscribers !== undefined
        ? (item.subscribers as number | null)
        : undefined,
    hiddenSubscriberCount: isVerified ? hiddenSubscriberCount || undefined : undefined,
    engagementRate: isVerified ? parsedEr : null,
    postsSampled:
      isVerified && typeof item.postsSampled === 'number' ? item.postsSampled : undefined,
    engagementBasis:
      isVerified &&
      (item.engagementBasis === 'views' ||
        item.engagementBasis === 'followers' ||
        item.engagementBasis === 'active_online')
        ? item.engagementBasis
        : isVerified
        ? platform === 'youtube'
          ? 'views'
          : platform === 'instagram'
          ? 'followers'
          : 'active_online'
        : undefined,
    engagementNote: isVerified && item.engagementNote ? String(item.engagementNote) : undefined,
    activeRate,
  };
}

export function ensureThreeChannels(
  channels: PlatformConnection[],
  slug: string
): PlatformConnection[] {
  const defaults = defaultChannelsFor(slug);
  const byPlat = new Map<PlatformKind, PlatformConnection>();
  for (const ch of channels) {
    byPlat.set(ch.platform, ch);
  }
  return defaults.map((def) => byPlat.get(def.platform) ?? def);
}

export function parseNumericPrice(raw: string): { inr: number; usd: number } {
  const pipeMatch = raw.match(/^(\d+)\|(\d+)$/);
  if (pipeMatch) {
    return { inr: Number(pipeMatch[1]), usd: Number(pipeMatch[2]) };
  }
  const digits = Number(raw.replace(/[^0-9]/g, ''));
  if (!Number.isFinite(digits) || digits <= 0) return { inr: 0, usd: 0 };
  if (raw.includes('$') && !raw.includes('₹')) {
    return { inr: Math.round(digits * 83), usd: digits };
  }
  return { inr: digits, usd: Math.max(10, Math.round(digits / 83)) };
}

export function mapDocToCreatorProfile(
  uid: string,
  data: Record<string, unknown>,
  authFallback?: { displayName?: string | null; email?: string | null }
): CreatorProfile {
  const emailPrefix = authFallback?.email ? authFallback.email.split('@')[0] : '';
  const nameFallback = String(data.displayName || data.name || authFallback?.displayName || '').trim();
  const slugFallback = nameFallback || emailPrefix || 'kredo-creator';
  const rawSlug = String(data.username || data.slug || '');
  const slug = sanitizeSlug(rawSlug, uid, slugFallback);
  const handle = sanitizeHandle(String(data.handle || rawSlug), slug, uid);
  const name = nameFallback || handle;

  // Prefer canonical creator_private.integrations before publicSocialLinks / legacy channels
  const rawSocial =
    Array.isArray(data.integrations) && data.integrations.length > 0
      ? (data.integrations as Record<string, unknown>[])
      : Array.isArray(data.publicSocialLinks) && data.publicSocialLinks.length > 0
      ? (data.publicSocialLinks as Record<string, unknown>[])
      : Array.isArray(data.channels)
      ? (data.channels as Record<string, unknown>[])
      : [];

  const mappedChannels = ensureThreeChannels(
    rawSocial.map((item) => mapPlatformToChannel(item, slug)),
    slug
  );

  // Prefer canonical rates/services before legacy packages
  const ratesMap = (data.rates || data.publicRates || {}) as Record<string, string>;
  const rawServices = Array.isArray(data.services)
    ? (data.services as ServicePackage[])
    : Array.isArray(data.publicServices)
    ? (data.publicServices as ServicePackage[])
    : null;

  const packages: RatePackage[] = rawServices
    ? rawServices.map((svc, idx) => {
        const parsed = parseNumericPrice(ratesMap[svc.id] || svc.price || '');
        return {
          id: svc.id || `pkg-${idx}`,
          title: svc.title || 'Collaboration Package',
          description: svc.description || svc.deliverables || '',
          priceInr: parsed.inr,
          priceUsd: parsed.usd,
        };
      })
    : Array.isArray(data.packages)
    ? (data.packages as RatePackage[])
    : [];

  // Prefer canonical portfolio / publicPortfolio before legacy caseStudies
  const rawPortfolio = Array.isArray(data.portfolio)
    ? (data.portfolio as PortfolioItem[])
    : Array.isArray(data.publicPortfolio)
    ? (data.publicPortfolio as PortfolioItem[])
    : null;

  const caseStudies: CaseStudy[] = rawPortfolio
    ? rawPortfolio.map((item, idx) => ({
        id: item.id || `cs-${idx}`,
        brand: item.brandName || item.brand || item.client || 'BRAND',
        title: item.campaignTitle || item.title || 'Campaign',
        views: item.keyMetrics?.[0]?.value || item.reach || item.metrics || '—',
        ctr: item.keyMetrics?.[1]?.value || item.engagementRate || '—',
        imageUrl: item.coverImageUrl || item.imageUrl || '',
        imageAlt: item.title || 'Case study',
        deliverables: item.deliverables || item.deliverable || '',
        summary: item.creatorCommentary || item.summary || item.description || '',
        campaignDate: item.campaignDate || item.date || '2026',
      }))
    : Array.isArray(data.caseStudies)
    ? (data.caseStudies as CaseStudy[])
    : [];

  const rawAud = (data.publicAudience || data.audienceDemographics) as
    | {
        topLocations?: { name: string; percentage: number }[];
        ageRanges?: { label: string; percentage: number }[];
      }
    | undefined;

  const audienceLocations: AudienceLocation[] = rawAud?.topLocations
    ? rawAud.topLocations.map((loc, idx) => ({
        country: loc.name,
        percentage: Number(loc.percentage) || 0,
        highlight: idx === 0,
      }))
    : Array.isArray(data.audienceLocations)
    ? (data.audienceLocations as AudienceLocation[])
    : [];

  const audienceAges: AudienceAgeGroup[] = rawAud?.ageRanges
    ? rawAud.ageRanges.map((age, idx) => ({
        range: age.label,
        percentage: Number(age.percentage) || 0,
        highlight: idx === 0,
      }))
    : Array.isArray(data.audienceAges)
    ? (data.audienceAges as AudienceAgeGroup[])
    : [];

  const published = data.publishingStatus
    ? data.publishingStatus === 'published'
    : typeof data.published === 'boolean'
    ? data.published
    : Boolean(data.publishPublicKit);

  const discovery =
    typeof data.discoveryOptIn === 'boolean'
      ? data.discoveryOptIn
      : Boolean(data.brandDiscovery);

  const bioCode = normalizeKfBioCode(
    data.handleVerificationCode || data.bioCode,
    generate8CharBioCode(uid, slug)
  );

  const hasVerified = mappedChannels.some((c) => c.verified);
  const computedReach = computeTotalReachLabel(mappedChannels, '0');
  const rawStoredTotal = String(data.totalFollowers || data.totalReach || '').trim();
  const totalReach = hasVerified
    ? computedReach !== '0'
      ? computedReach
      : rawStoredTotal || '0'
    : '0';

  const computedAvgEng = computeVerifiedAvgEngagement(mappedChannels);
  const rawStoredEng = String(data.avgEngagementRate || data.avgEngagement || '').trim();
  const avgEngagement = hasVerified
    ? computedAvgEng !== '—'
      ? computedAvgEng
      : rawStoredEng && rawStoredEng !== '0%' && rawStoredEng !== '—'
      ? rawStoredEng
      : '—'
    : '—';

  return {
    id: uid,
    ownerUid: uid,
    slug,
    name,
    handle,
    location: String(data.location || ''),
    niches: Array.isArray(data.categories)
      ? (data.categories as string[]).slice(0, 6)
      : Array.isArray(data.niches)
      ? (data.niches as string[]).slice(0, 6)
      : [],
    bio: String(data.bio || ''),
    avatarUrl: String(data.profilePhotoUrl || data.profilePhoto || data.avatarUrl || ''),
    totalReach,
    reachDelta: hasVerified ? String(data.reachDelta || 'VERIFIED LIVE') : 'LIVE SYNC READY',
    avgEngagement,
    responseTime: String(data.responseTime || '< 4 hrs'),
    syncedAgo: formatRelativeTime(data.lastUpdatedAt || data.updatedAt).toUpperCase(),
    bioCode,
    publishPublicKit: published,
    brandDiscovery: discovery,
    channels: mappedChannels,
    packages,
    audienceLocations,
    audienceAges,
    caseStudies,
  };
}
