import { CreatorProfile, CurrencyMode } from '../types/kredo';
import { formatPrice, getStartingPackagePrice, getTopPlatformStat } from './kitExportLogic';

export type RouteName =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'connect'
  | 'discover'
  | 'saved'
  | 'public-profile'
  | 'demo'
  | 'editor'
  | 'inquiries'
  | 'privacy'
  | 'terms'
  | 'refund-policy'
  | 'about'
  | 'contact'
  | 'pricing';

export interface ParsedRoute {
  name: RouteName;
  username?: string;
  authMode?: 'signin' | 'signup';
}

export interface SectionVisibility {
  platformProof: boolean;
  rateCard: boolean;
  audience: boolean;
  caseStudies: boolean;
}

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  platformProof: true,
  rateCard: true,
  audience: true,
  caseStudies: true,
};

export function parseRoute(pathname: string): ParsedRoute {
  const withoutHash = pathname.split('#')[0] || '/';
  const clean = withoutHash.replace(/\/+$/, '') || '/';

  if (clean === '/') {
    return { name: 'landing' };
  }
  if (clean === '/demo' || clean === '/p/demo' || clean === '/profile/demo') {
    return { name: 'demo', username: 'demo' };
  }
  if (clean === '/login' || clean === '/signin') {
    return { name: 'auth', authMode: 'signin' };
  }
  if (clean === '/signup') {
    return { name: 'auth', authMode: 'signup' };
  }
  if (clean === '/dashboard' || clean === '/studio') {
    return { name: 'dashboard' };
  }
  if (clean === '/integrations' || clean === '/connect') {
    return { name: 'connect' };
  }
  if (clean === '/discover') {
    return { name: 'discover' };
  }
  if (clean === '/brand/saved') {
    return { name: 'saved' };
  }
  if (clean === '/media-kit/edit' || clean === '/editor') {
    return { name: 'editor' };
  }
  if (clean === '/inquiries') {
    return { name: 'inquiries' };
  }
  if (clean === '/privacy' || clean === '/privacy-policy') {
    return { name: 'privacy' };
  }
  if (clean === '/terms' || clean === '/terms-and-conditions') {
    return { name: 'terms' };
  }
  if (
    clean === '/refund-policy' ||
    clean === '/refunds' ||
    clean === '/cancellation-policy'
  ) {
    return { name: 'refund-policy' };
  }
  if (clean === '/about' || clean === '/about-us') {
    return { name: 'about' };
  }
  if (clean === '/contact' || clean === '/contact-us') {
    return { name: 'contact' };
  }
  if (clean === '/pricing') {
    return { name: 'pricing' };
  }

  const publicPrefixes = ['/p/', '/profile/', '/discover/profile/', '/kit/'];
  for (const prefix of publicPrefixes) {
    if (clean.startsWith(prefix)) {
      const slug = decodeURIComponent(clean.slice(prefix.length)).trim().replace(/^@/, '');
      if (slug) {
        return { name: 'public-profile', username: slug };
      }
    }
  }

  return { name: 'landing' };
}

export function looksLikeFirebaseUid(val: string, uid?: string): boolean {
  const cleaned = val.trim().replace(/^@+/, '');
  if (!cleaned) return false;
  if (uid && cleaned.toLowerCase() === uid.toLowerCase()) return true;
  return (
    /^[a-zA-Z0-9]{24,36}$/.test(cleaned) &&
    /[A-Z]/.test(cleaned) &&
    /[a-z]/.test(cleaned) &&
    /\d/.test(cleaned)
  );
}

export function normalizeKfBioCode(rawCode: unknown, fallbackCode: string): string {
  const trimmed = String(rawCode || '').trim().toUpperCase();
  if (/^KR-[A-Z0-9]{6,12}$/.test(trimmed)) return trimmed;
  if (/^KF-[A-Z0-9]{6,12}$/.test(trimmed)) return `KR-${trimmed.slice(3)}`;
  if (/^PD-[A-Z0-9]{6,12}$/.test(trimmed)) return `KR-${trimmed.slice(3)}`;
  return fallbackCode;
}

export function getCustomApiKeyStorageKey(platform: 'youtube' | 'instagram', uid: string): string {
  return platform === 'youtube'
    ? `kitfolio_yt_custom_key_${uid}`
    : `kitfolio_ig_rapidapi_key_${uid}`;
}

export function validateRequiredVerificationApiKey(
  platform: 'youtube' | 'instagram' | 'discord',
  ytApiKey: string,
  igApiKey: string
): string | null {
  if (platform === 'youtube' && !ytApiKey.trim()) {
    return 'YouTube Data API v3 key is required. Please enter your API key before verifying.';
  }
  if (platform === 'instagram' && !igApiKey.trim()) {
    return 'Instagram RapidAPI key is required. Please enter your API key before verifying.';
  }
  return null;
}

export function loadSectionVisibility(kitId: string): SectionVisibility {
  try {
    const raw = window.localStorage.getItem(`kredo_section_vis_${kitId}`);
    if (!raw) return DEFAULT_SECTION_VISIBILITY;
    const parsed = JSON.parse(raw) as Partial<SectionVisibility>;
    return {
      platformProof: parsed.platformProof ?? true,
      rateCard: parsed.rateCard ?? true,
      audience: parsed.audience ?? true,
      caseStudies: parsed.caseStudies ?? true,
    };
  } catch {
    return DEFAULT_SECTION_VISIBILITY;
  }
}

export function saveSectionVisibility(kitId: string, vis: SectionVisibility): void {
  try {
    window.localStorage.setItem(`kredo_section_vis_${kitId}`, JSON.stringify(vis));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInquiryNotes(uid: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(`kredo_inquiry_notes_${uid}`);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

export function saveInquiryNote(uid: string, inquiryId: string, note: string): Record<string, string> {
  const current = loadInquiryNotes(uid);
  const next = { ...current, [inquiryId]: note };
  try {
    window.localStorage.setItem(`kredo_inquiry_notes_${uid}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export async function exportStoryFlexPng(
  creator: CreatorProfile,
  currency: CurrencyMode
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const starting = getStartingPackagePrice(creator);
  const rateLabel = formatPrice(starting.inr, starting.usd, currency, true);
  const verifiedCount = creator.channels.filter((c) => c.verified).length;
  const topStat = getTopPlatformStat(creator);
  const avatarImg = await loadCanvasImage(creator.avatarUrl);

  // Matte Carbon background
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let x = 90; x < 1080; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke: string
  ) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  // Main Carbon Bento card
  drawRoundedRect(84, 140, 912, 1640, 40, '#131316', 'rgba(255,255,255,0.12)');

  // Header brand lockup with Kredo Cipher Mark
  ctx.save();
  ctx.translate(144, 210);
  ctx.scale(0.64, 0.64);
  ctx.fillStyle = '#FAFAFA';
  for (const d of [
    'M27 5 L8 24 L8 38 L35.4 65.4 L43.3 57.5 L19.2 33.4 L19.2 28.6 L27 20.8 Z',
    'M65 5 L92 5 L80.8 16.2 L69.6 16.2 L38.5 47.3 L30.6 39.4 Z',
    'M80.8 25.4 L80.8 41.2 L27 95 L8 76 L8 62 L17.2 52.8 L25.1 60.7 L19.2 66.6 L19.2 71.4 L27 79.2 Z',
    'M65 95 L48.7 78.7 L56.6 70.8 L69.6 83.8 L80.8 83.8 L92 95 Z',
  ]) {
    ctx.fill(new Path2D(d));
  }
  ctx.fillStyle = '#00E599';
  for (const d of [
    'M27 5 L43.3 21.3 L35.4 29.2 L27 20.8 Z',
    'M92 5 L92 30 L80.8 41.2 L80.8 16.2 Z',
    'M56.6 34.6 L61.4 39.4 L53.5 47.3 L48.7 42.5 Z',
    'M74.7 52.7 L92 70 L92 95 L80.8 83.8 L80.8 74.6 L66.8 60.6 Z',
  ]) {
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('Kredo', 228, 256);

  // Verified Creator badge
  drawRoundedRect(606, 216, 330, 52, 26, '#0A241B', 'rgba(0,229,153,0.45)');
  ctx.fillStyle = '#00E599';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('● VERIFIED CREATOR', 636, 250);

  // Avatar photo or initials fallback
  drawRoundedRect(144, 340, 148, 148, 28, '#18181B', 'rgba(255,255,255,0.14)');
  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(144, 340, 148, 148, 28);
    ctx.clip();
    const scale = Math.max(148 / avatarImg.width, 148 / avatarImg.height);
    const drawW = avatarImg.width * scale;
    const drawH = avatarImg.height * scale;
    ctx.drawImage(avatarImg, 144 + (148 - drawW) / 2, 340 + (148 - drawH) / 2, drawW, drawH);
    ctx.restore();
  } else {
    const initials =
      creator.name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'KR';
    ctx.fillStyle = '#FAFAFA';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText(initials, 180, 432);
  }

  // Creator identity
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 60px "Space Grotesk", sans-serif';
  ctx.fillText(creator.name.slice(0, 22), 144, 570);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 28px "JetBrains Mono", monospace';
  const locText = creator.location ? `  ·  ${creator.location}` : '';
  ctx.fillText(`${creator.handle}${locText}`.slice(0, 40), 144, 624);

  // Niches line
  ctx.fillStyle = '#71717A';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(creator.niches.join('  ·  ').toUpperCase().slice(0, 46), 144, 678);

  // Big Reach Inset
  drawRoundedRect(144, 736, 792, 240, 28, '#18181B', 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL VERIFIED REACH', 194, 800);
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 102px "JetBrains Mono", monospace';
  ctx.fillText(creator.totalReach, 194, 926);

  // Top Platform Stat Inset
  drawRoundedRect(144, 1006, 792, 180, 28, '#18181B', 'rgba(0,229,153,0.24)');
  ctx.fillStyle = '#00E599';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    `TOP PLATFORM  ·  ${topStat.platformLabel.toUpperCase()}`,
    194,
    1062
  );
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 58px "JetBrains Mono", monospace';
  ctx.fillText(`${topStat.metricValue} ${topStat.metricLabel}`.slice(0, 22), 194, 1142);

  // 2-col stats insets
  drawRoundedRect(144, 1216, 380, 190, 28, '#18181B', 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('AVG ENGAGEMENT', 184, 1278);
  ctx.fillStyle = '#00E599';
  ctx.font = '700 58px "JetBrains Mono", monospace';
  ctx.fillText(creator.avgEngagement, 184, 1362);

  drawRoundedRect(556, 1216, 380, 190, 28, '#18181B', 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('COLLABS FROM', 596, 1278);
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 58px "JetBrains Mono", monospace';
  ctx.fillText(rateLabel, 596, 1362);

  // Verified channels strip
  ctx.fillStyle = '#00E599';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(
    `${verifiedCount}/${creator.channels.length} CHANNELS VERIFIED  ·  ${creator.bioCode}`,
    194,
    1496
  );

  // Footer URL bar
  drawRoundedRect(144, 1554, 792, 120, 24, '#FFFFFF', '#FFFFFF');
  ctx.fillStyle = '#09090B';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(`kredo.so/p/${creator.slug}`.slice(0, 34), 196, 1626);

  const link = document.createElement('a');
  link.download = `kredo-story-${creator.slug}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
