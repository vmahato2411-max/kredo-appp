import test from 'node:test';
import assert from 'node:assert/strict';
import {
  looksLikeFirebaseUid,
  normalizeKfBioCode,
  parseRoute,
} from './kredoUiState';

test('parseRoute resolves all flagship Kredo paths accurately', () => {
  assert.deepEqual(parseRoute('/'), { name: 'landing' });
  assert.deepEqual(parseRoute('/demo'), { name: 'demo', username: 'demo' });
  assert.deepEqual(parseRoute('/p/demo'), { name: 'demo', username: 'demo' });
  assert.deepEqual(parseRoute('/login'), { name: 'auth', authMode: 'signin' });
  assert.deepEqual(parseRoute('/signin'), { name: 'auth', authMode: 'signin' });
  assert.deepEqual(parseRoute('/signup'), { name: 'auth', authMode: 'signup' });
  assert.deepEqual(parseRoute('/dashboard'), { name: 'dashboard' });
  assert.deepEqual(parseRoute('/integrations'), { name: 'connect' });
  assert.deepEqual(parseRoute('/discover'), { name: 'discover' });
  assert.deepEqual(parseRoute('/brand/saved'), { name: 'saved' });
  assert.deepEqual(parseRoute('/media-kit/edit'), { name: 'editor' });
  assert.deepEqual(parseRoute('/inquiries'), { name: 'inquiries' });
  assert.deepEqual(parseRoute('/p/creator-handle'), {
    name: 'public-profile',
    username: 'creator-handle',
  });
  assert.deepEqual(parseRoute('/profile/@creator-handle'), {
    name: 'public-profile',
    username: 'creator-handle',
  });
  assert.deepEqual(parseRoute('/discover/profile/creator-handle'), {
    name: 'public-profile',
    username: 'creator-handle',
  });
  assert.deepEqual(parseRoute('/privacy'), { name: 'privacy' });
  assert.deepEqual(parseRoute('/privacy#grievance'), { name: 'privacy' });
  assert.deepEqual(parseRoute('/terms'), { name: 'terms' });
  assert.deepEqual(parseRoute('/refund-policy'), { name: 'refund-policy' });
  assert.deepEqual(parseRoute('/about'), { name: 'about' });
  assert.deepEqual(parseRoute('/contact'), { name: 'contact' });
  assert.deepEqual(parseRoute('/pricing'), { name: 'pricing' });
});

test('looksLikeFirebaseUid detects raw Firebase UIDs while allowing real creator handles', () => {
  assert.equal(looksLikeFirebaseUid('@M8pPgHTS3tVXDKIIgBu8AQo3yfT2'), true);
  assert.equal(looksLikeFirebaseUid('M8pPgHTS3tVXDKIIgBu8AQo3yfT2', 'M8pPgHTS3tVXDKIIgBu8AQo3yfT2'), true);
  assert.equal(looksLikeFirebaseUid('@vedanshm_2411'), false);
  assert.equal(looksLikeFirebaseUid('@rohanverma'), false);
});

test('normalizeKfBioCode converts legacy PD- and KF- codes to KR- prefix', () => {
  assert.equal(normalizeKfBioCode('PD-53TA7GJQ', 'KR-FALLBACK'), 'KR-53TA7GJQ');
  assert.equal(normalizeKfBioCode('kf-abcd2345', 'KR-FALLBACK'), 'KR-ABCD2345');
  assert.equal(normalizeKfBioCode('', 'KR-FALLBACK'), 'KR-FALLBACK');
});
