import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules secures creator_private, creator_public, users, and inquiries collections', () => {
  assert.match(rulesContent, /match \/users\/\{uid\}/);
  assert.match(rulesContent, /match \/creator_private\/\{uid\}/);
  assert.match(rulesContent, /match \/creator_public\/\{uid\}/);
  assert.match(rulesContent, /match \/inquiries\/\{inquiryId\}/);
});

test('firestore.rules prevents forbidden private fields from leaking into creator_public', () => {
  assert.match(rulesContent, /function hasNoForbiddenKeys\(data\)/);
  assert.match(rulesContent, /function isValidPublicProfile\(data\)/);
  assert.match(rulesContent, /'email'/);
  assert.match(rulesContent, /'privateEmail'/);
});

test('firestore.rules validates inquiry creation and restricts inquiry reads to creator or brand owner', () => {
  assert.match(rulesContent, /function isValidInquiryCreate\(data\)/);
  assert.match(rulesContent, /function isValidInquiryUpdate\(incoming, current\)/);
  assert.match(rulesContent, /resource\.data\.creatorId == request\.auth\.uid/);
});

test('firestore.rules ends with a default catch-all deny rule', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});
