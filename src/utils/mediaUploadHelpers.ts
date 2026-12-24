export const SUPPORTED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const MAX_AVATAR_DIMENSION = 400;
export const MAX_CASE_STUDY_WIDTH = 640;
export const MAX_CASE_STUDY_HEIGHT = 360;
export const MAX_UPLOAD_BINARY_BYTES = 85 * 1024; // 85 KB
export const MAX_FALLBACK_DATA_URL_CHARS = 89_500; // < 90 KB to stay strictly inside firestore.rules (100,000)

export function isSupportedImageMimeType(mimeType: string): boolean {
  const normalized = (mimeType || '').trim().toLowerCase();
  return (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(normalized);
}

export function computeConstrainedDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(srcWidth || 1));
  const safeH = Math.max(1, Math.round(srcHeight || 1));
  const ratio = Math.min(1, maxWidth / safeW, maxHeight / safeH);
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio)),
  };
}

export function sanitizeStorageSegment(rawId: string, fallback = 'item'): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  return cleaned || fallback;
}

export function buildAvatarStoragePath(uid: string): string {
  const safeUid = sanitizeStorageSegment(uid, 'user');
  return `profiles/${safeUid}/avatar.jpg`;
}

export function buildPortfolioCoverStoragePath(uid: string, caseStudyId: string): string {
  const safeUid = sanitizeStorageSegment(uid, 'user');
  const safeId = sanitizeStorageSegment(caseStudyId, 'cover');
  return `portfolio/${safeUid}/${safeId}/cover.jpg`;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}
