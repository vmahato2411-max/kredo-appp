import { trackUsageMetric } from '../lib/telemetry';

export interface CookieConsentRecord {
  version: 1;
  essential: true;
  analytics: boolean;
  updatedAt: string;
}

export const COOKIE_CONSENT_STORAGE_KEY = 'kredo_cookie_consent_v1';

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage !== undefined) return customStorage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadCookieConsent(customStorage?: StorageLike | null): CookieConsentRecord | null {
  const storage = resolveStorage(customStorage);
  if (!storage) return null;
  try {
    const raw = storage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentRecord>;
    if (parsed && parsed.version === 1 && typeof parsed.analytics === 'boolean') {
      return {
        version: 1,
        essential: true,
        analytics: parsed.analytics,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(
  analytics: boolean,
  customStorage?: StorageLike | null
): CookieConsentRecord {
  const record: CookieConsentRecord = {
    version: 1,
    essential: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };

  const storage = resolveStorage(customStorage);
  if (storage) {
    try {
      storage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota / private browsing restriction
    }
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kredo:consent-changed', { detail: record }));
  }

  return record;
}

export function hasAnalyticsConsent(customStorage?: StorageLike | null): boolean {
  const current = loadCookieConsent(customStorage);
  return Boolean(current?.analytics);
}

/**
 * Only logs non-essential usage metrics when the user has explicitly opted into analytics cookies.
 */
export function trackConsentedUsageMetric(
  eventName: string,
  customStorage?: StorageLike | null
): boolean {
  if (!hasAnalyticsConsent(customStorage)) {
    return false;
  }
  trackUsageMetric(eventName);
  return true;
}

export const CONSENT_CHECKBOX_LABEL =
  'I agree to the Privacy Policy and Terms & Conditions, and consent to Kredo processing my details for this request.';
