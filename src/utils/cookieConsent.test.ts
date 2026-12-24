import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COOKIE_CONSENT_STORAGE_KEY,
  hasAnalyticsConsent,
  loadCookieConsent,
  saveCookieConsent,
  trackConsentedUsageMetric,
} from './cookieConsent';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

test('loadCookieConsent returns null before user makes a choice', () => {
  const mem = createMemoryStorage();
  assert.equal(loadCookieConsent(mem), null);
  assert.equal(hasAnalyticsConsent(mem), false);
});

test('saveCookieConsent persists essential-only preference with analytics false', () => {
  const mem = createMemoryStorage();
  const saved = saveCookieConsent(false, mem);
  assert.equal(saved.essential, true);
  assert.equal(saved.analytics, false);
  assert.equal(hasAnalyticsConsent(mem), false);
  assert.equal(trackConsentedUsageMetric('test_event', mem), false);
  assert.ok(mem.getItem(COOKIE_CONSENT_STORAGE_KEY));
});

test('saveCookieConsent enables analytics telemetry only after explicit opt-in', () => {
  const mem = createMemoryStorage();
  const saved = saveCookieConsent(true, mem);
  assert.equal(saved.essential, true);
  assert.equal(saved.analytics, true);
  assert.equal(hasAnalyticsConsent(mem), true);
  assert.equal(trackConsentedUsageMetric('test_event', mem), true);
});
