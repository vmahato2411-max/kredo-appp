import { CreatorProfile, CurrencyMode, PlatformConnection } from '../types/kredo';

export function formatPrice(
  priceInr: number,
  priceUsd: number,
  currency: CurrencyMode,
  compact = false
): string {
  if (currency === 'INR') {
    if (compact && priceInr >= 1000 && priceInr % 1000 === 0) {
      return `₹${priceInr / 1000}K`;
    }
    return `₹${priceInr.toLocaleString('en-IN')}`;
  }
  return `$${priceUsd.toLocaleString('en-US')}`;
}

export function formatPdfPrice(
  priceInr: number,
  priceUsd: number,
  currency: CurrencyMode
): string {
  if (currency === 'INR') {
    return `INR ${priceInr.toLocaleString('en-IN')}`;
  }
  return `USD $${priceUsd.toLocaleString('en-US')}`;
}

export function getStartingPackagePrice(creator: CreatorProfile): { inr: number; usd: number } {
  if (!creator.packages.length) {
    return { inr: 25000, usd: 300 };
  }
  return creator.packages.reduce(
    (min, pkg) => (pkg.priceInr < min.inr ? { inr: pkg.priceInr, usd: pkg.priceUsd } : min),
    { inr: creator.packages[0].priceInr, usd: creator.packages[0].priceUsd }
  );
}

export function getPublicKitUrl(slug: string, origin?: string): string {
  const cleanSlug = (slug || 'kredo-creator').trim().replace(/^@+/, '').replace(/^\/+/, '');
  const base =
    (origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://kredo.so')).replace(
      /\/+$/,
      ''
    );
  return `${base}/p/${cleanSlug}`;
}

export function parseCompactReach(raw?: string): number {
  if (!raw) return 0;
  const cleaned = raw.trim().toUpperCase().replace(/,/g, '');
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

export interface TopPlatformStat {
  platformLabel: string;
  metricLabel: string;
  metricValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  handle: string;
  verified: boolean;
}

export function getTopPlatformStat(creator: CreatorProfile): TopPlatformStat {
  const channels = creator.channels || [];
  const verifiedChannels = channels.filter((c) => c.verified);
  const pool = verifiedChannels.length > 0 ? verifiedChannels : channels;

  if (pool.length === 0) {
    return {
      platformLabel: 'Verified Reach',
      metricLabel: 'TOTAL REACH',
      metricValue: creator.totalReach || '0',
      secondaryLabel: 'AVG ENG.',
      secondaryValue: creator.avgEngagement || '0.0%',
      handle: creator.handle,
      verified: false,
    };
  }

  let best: PlatformConnection = pool[0];
  let bestScore = parseCompactReach(best.metric1Value);
  for (const ch of pool.slice(1)) {
    const score = parseCompactReach(ch.metric1Value);
    if (score > bestScore) {
      best = ch;
      bestScore = score;
    }
  }

  return {
    platformLabel: best.name,
    metricLabel: best.metric1Label,
    metricValue: best.metric1Value || '0',
    secondaryLabel: best.metric2Label,
    secondaryValue: best.metric2Value || '—',
    handle: best.handle || creator.handle,
    verified: best.verified,
  };
}
