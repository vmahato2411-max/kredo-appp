import {
  CreatorProfile,
  PlatformIntegration,
  ServicePackage,
  PortfolioItem,
} from '../types';

const BIO_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a deterministic 8-character anti-spoof verification code (KR-XXXXXXXX)
 * matching MediaKitEditorPage and PublicProfilePage (e.g. KR-53TA7GJQ for @vedanshm_2411).
 */
export function generate8CharBioCode(uid?: string | null, username?: string | null): string {
  const cleanUser = (username || 'creator').replace(/^@/, '').toLowerCase().trim() || 'creator';
  const seed = `${uid || ''}::${cleanUser}::kitfolio_v1`;
  let h1 = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h1 ^= seed.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  let h2 = 0x9e3779b9;
  const seed2 = `pass2::${seed}::v1`;
  for (let i = 0; i < seed2.length; i++) {
    h2 ^= seed2.charCodeAt(i);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    h2 ^= h2 >>> 13;
  }
  let chars = '';
  let v1 = h1 >>> 0;
  let v2 = h2 >>> 0;
  for (let i = 0; i < 4; i++) {
    chars += BIO_CODE_ALPHABET[v1 % BIO_CODE_ALPHABET.length];
    v1 = Math.floor(v1 / BIO_CODE_ALPHABET.length) ^ (i * 17);
  }
  for (let i = 0; i < 4; i++) {
    chars += BIO_CODE_ALPHABET[v2 % BIO_CODE_ALPHABET.length];
    v2 = Math.floor(v2 / BIO_CODE_ALPHABET.length) ^ (i * 31);
  }
  return `KR-${chars}`;
}

/**
 * Generates a deterministic 8-character verification code (KR-XXXXXXXX).
 */
export function generateBioCode(uidOrHandle?: string | null, username?: string | null): string {
  if (username) {
    return generate8CharBioCode(uidOrHandle, username);
  }
  return generate8CharBioCode(undefined, uidOrHandle || 'creator');
}

/**
 * Validates whether a provided URL is a valid, clickable external social channel URL.
 * Supports Instagram (https://instagram.com/...), YouTube (https://youtube.com/@...),
 * Discord (https://discord.gg/...), Twitch, Twitter/X.
 */
export function isValidSocialUrl(url?: string | null, platform?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();

  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');

    if (platform) {
      const platLower = platform.toLowerCase();
      if (platLower.includes('instagram')) {
        return host.includes('instagram.com') && parsed.pathname.length > 1;
      }
      if (platLower.includes('youtube')) {
        return (host.includes('youtube.com') || host.includes('youtu.be')) && parsed.pathname.length > 1;
      }
      if (platLower.includes('discord')) {
        return (host.includes('discord.gg') || host.includes('discord.com')) && parsed.pathname.length > 1;
      }
    }

    return (
      host.includes('instagram.com') ||
      host.includes('youtube.com') ||
      host.includes('youtu.be') ||
      host.includes('discord.gg') ||
      host.includes('discord.com') ||
      host.includes('tiktok.com') ||
      host.includes('twitch.tv') ||
      host.includes('twitter.com') ||
      host.includes('x.com')
    );
  } catch {
    return false;
  }
}

/**
 * Normalizes a creator handle or URL into a clickable external channel URL.
 */
export function formatSocialChannelUrl(platform: string, handleOrUrl?: string | null): string {
  if (!handleOrUrl || typeof handleOrUrl !== 'string') return '';
  const trimmed = handleOrUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  const cleanHandle = trimmed.replace(/^@/, '');
  const platLower = platform.toLowerCase();

  if (platLower.includes('instagram')) {
    return `https://instagram.com/${cleanHandle}`;
  }
  if (platLower.includes('youtube')) {
    return `https://youtube.com/@${cleanHandle}`;
  }
  if (platLower.includes('discord')) {
    return `https://discord.gg/${cleanHandle.replace(/^discord\.gg\//i, '')}`;
  }
  if (platLower.includes('tiktok')) {
    return `https://tiktok.com/@${cleanHandle}`;
  }
  if (platLower.includes('twitch')) {
    return `https://twitch.tv/${cleanHandle}`;
  }
  if (platLower.includes('twitter') || platLower.includes('x')) {
    return `https://x.com/${cleanHandle}`;
  }

  return `https://${platLower}.com/${cleanHandle}`;
}

export interface ReadinessEvaluation {
  score: number;
  hasIdentity: boolean;
  hasPhoto: boolean;
  hasBioAndCategory: boolean;
  hasSocialStats: boolean;
  hasValidSocialChannelUrl: boolean;
  hasRatesOrPackage: boolean;
  hasCaseStudy: boolean;
  hasPublishedProfile: boolean;
  isDiscoveryEligible: boolean;
  helperMessage: string;
}

/**
 * Calculates creator Share Readiness Score (0 - 100%) and checks discovery gate eligibility.
 * Requires:
 * 1. Score >= 70%
 * 2. Display Name & username (hasIdentity)
 * 3. Bio & Niche category (hasBioAndCategory)
 * 4. At least 1 valid social channel URL (hasValidSocialChannelUrl)
 * 5. At least 1 Rate Package or Case Study (hasRatesOrPackage || hasCaseStudy)
 */
export function calculateShareReadiness(
  profile: Partial<CreatorProfile>,
  integrations: PlatformIntegration[] = [],
  services: ServicePackage[] = [],
  portfolio: PortfolioItem[] = [],
  isPublished = false
): ReadinessEvaluation {
  // Milestone 1: Display name & @username claimed (+15%)
  const hasIdentity = Boolean(
    profile.displayName?.trim() &&
    profile.handle?.trim()
  );

  // Milestone 2: Editorial profile photo uploaded (+15%)
  const hasPhoto = Boolean(
    profile.profilePhotoUrl ||
    profile.profilePhoto ||
    profile.avatarUrl ||
    profile.avatar
  );

  // Milestone 3: Bio & primary niche category selected (+15%)
  const hasBioAndCategory = Boolean(
    profile.bio?.trim() &&
    (profile.category || (profile.categories && profile.categories.length > 0))
  );

  // At least 1 valid social channel URL
  const hasValidSocialChannelUrl = integrations.some((i) =>
    isValidSocialUrl(i.channelUrl) ||
    isValidSocialUrl(i.url) ||
    (Boolean(i.handle?.trim()) && isValidSocialUrl(formatSocialChannelUrl(i.platform || i.name, i.handle)))
  );

  // Milestone 4: Platform statistics configured with valid channel URL (+15%)
  const hasSocialStats = integrations.some(
    (i) => Boolean(i.followers || i.metrics?.followers || i.connected)
  ) && hasValidSocialChannelUrl;

  // Milestone 5: At least 1 Collaboration Package or Starting Rate configured (+15%)
  const hasRatesOrPackage = Boolean(
    services.length > 0 ||
    profile.startingRate?.trim()
  );

  // Milestone 6: At least 1 Brand Case Study added (+15%)
  const hasCaseStudy = portfolio.length > 0;

  // Milestone 7: Public profile published (+10%)
  const hasPublishedProfile = Boolean(isPublished);

  // Compute total score (0 - 100)
  let score = 0;
  if (hasIdentity) score += 15;
  if (hasPhoto) score += 15;
  if (hasBioAndCategory) score += 15;
  if (hasSocialStats) score += 15;
  if (hasRatesOrPackage) score += 15;
  if (hasCaseStudy) score += 15;
  if (hasPublishedProfile) score += 10;

  // Discovery Gate:
  // Must reach >= 70% AND meet the required anchors:
  // Display Name/username, Bio/Niche, at least 1 valid social channel URL, and at least 1 Rate Package or Case Study
  const hasRequiredAnchors =
    hasIdentity &&
    hasBioAndCategory &&
    hasValidSocialChannelUrl &&
    (hasRatesOrPackage || hasCaseStudy);

  const isDiscoveryEligible = score >= 70 && hasRequiredAnchors;

  const helperMessage =
    "Complete at least 70% of your profile (including 1 social channel link and 1 package or case study) to unlock public Brand Discovery.";

  return {
    score,
    hasIdentity,
    hasPhoto,
    hasBioAndCategory,
    hasSocialStats,
    hasValidSocialChannelUrl,
    hasRatesOrPackage,
    hasCaseStudy,
    hasPublishedProfile,
    isDiscoveryEligible,
    helperMessage,
  };
}
