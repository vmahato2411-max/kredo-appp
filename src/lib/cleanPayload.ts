/**
 * Payload Sanitization and Diagnostic Utility for Firestore Document Operations
 *
 * 1. Deeply finds and reports undefined field paths.
 * 2. Recursively strips undefined keys from objects and removes undefined items from arrays.
 * 3. Enforces an explicit allowlist of public fields for creator_public/{uid} writes.
 */

/**
 * Finds all undefined field paths in an arbitrary value/object/array.
 * Returns an array of dot-notated field paths (e.g. ['publicSocialLinks.0.followers', 'location']).
 */
export function findUndefinedFieldPaths(value: unknown, currentPath = ''): string[] {
  const undefinedPaths: string[] = [];

  if (value === undefined) {
    undefinedPaths.push(currentPath || '(root)');
    return undefinedPaths;
  }

  if (value === null || typeof value !== 'object') {
    return undefinedPaths;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      const itemPath = currentPath ? `${currentPath}.${index}` : `${index}`;
      if (item === undefined) {
        undefinedPaths.push(itemPath);
      } else if (typeof item === 'object' && item !== null) {
        undefinedPaths.push(...findUndefinedFieldPaths(item, itemPath));
      }
    });
    return undefinedPaths;
  }

  // Plain object
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const fieldPath = currentPath ? `${currentPath}.${key}` : key;
    if (val === undefined) {
      undefinedPaths.push(fieldPath);
    } else if (typeof val === 'object' && val !== null) {
      undefinedPaths.push(...findUndefinedFieldPaths(val, fieldPath));
    }
  }

  return undefinedPaths;
}

/**
 * Recursively removes any property whose value is undefined from objects.
 * Removes any undefined element from arrays.
 * Never mutates input in-place.
 */
export function removeUndefinedRecursively<T>(input: T): T {
  if (input === undefined) {
    return input;
  }

  if (input === null || typeof input !== 'object') {
    return input;
  }

  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => removeUndefinedRecursively(item)) as unknown as T;
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (val !== undefined) {
      cleaned[key] = removeUndefinedRecursively(val);
    }
  }

  return cleaned as T;
}

/**
 * Explicit allowlist of allowed fields for creator_public/{uid}
 */
export const ALLOWED_PUBLIC_FIELDS = [
  'uid',
  'username',
  'displayName',
  'profilePhoto',
  'profilePhotoUrl',
  'bio',
  'location',
  'categories',
  'publicSocialLinks',
  'publicServices',
  'publicRates',
  'publicPortfolio',
  'publicPartnerships',
  'publicAudience',
  'visibleSections',
  'published',
  'discoveryOptIn',
  'handleVerificationCode',
  'handleVerificationStatus',
  'availability',
  'avgEngagementRate',
  'startingRate',
  'totalFollowers',
  'isPlatformVerified',
  'coverImage',
  'coverHeaderMedia',
  'lastUpdatedAt',
] as const;
