import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAvatarStoragePath,
  buildPortfolioCoverStoragePath,
  computeConstrainedDimensions,
  estimateDataUrlBytes,
  isSupportedImageMimeType,
  MAX_AVATAR_DIMENSION,
  MAX_CASE_STUDY_HEIGHT,
  MAX_CASE_STUDY_WIDTH,
} from './mediaUploadHelpers';

test('isSupportedImageMimeType accepts only JPEG, PNG, and WebP', () => {
  assert.equal(isSupportedImageMimeType('image/jpeg'), true);
  assert.equal(isSupportedImageMimeType('image/png'), true);
  assert.equal(isSupportedImageMimeType('image/webp'), true);
  assert.equal(isSupportedImageMimeType('IMAGE/WEBP'), true);
  assert.equal(isSupportedImageMimeType('image/gif'), false);
  assert.equal(isSupportedImageMimeType('application/pdf'), false);
  assert.equal(isSupportedImageMimeType(''), false);
});

test('computeConstrainedDimensions scales proportionally without upscaling', () => {
  assert.deepEqual(
    computeConstrainedDimensions(1600, 1200, MAX_AVATAR_DIMENSION, MAX_AVATAR_DIMENSION),
    { width: 400, height: 300 }
  );
  assert.deepEqual(
    computeConstrainedDimensions(300, 200, MAX_AVATAR_DIMENSION, MAX_AVATAR_DIMENSION),
    { width: 300, height: 200 }
  );
  assert.deepEqual(
    computeConstrainedDimensions(1920, 1080, MAX_CASE_STUDY_WIDTH, MAX_CASE_STUDY_HEIGHT),
    { width: 640, height: 360 }
  );
  assert.deepEqual(
    computeConstrainedDimensions(1000, 1000, MAX_CASE_STUDY_WIDTH, MAX_CASE_STUDY_HEIGHT),
    { width: 360, height: 360 }
  );
});

test('Storage paths match storage.rules locations', () => {
  assert.equal(buildAvatarStoragePath('uid123'), 'profiles/uid123/avatar.jpg');
  assert.equal(
    buildPortfolioCoverStoragePath('uid123', 'cs-456'),
    'portfolio/uid123/cs-456/cover.jpg'
  );
  assert.equal(
    buildPortfolioCoverStoragePath('uid/bad', 'cs/123'),
    'portfolio/uid_bad/cs_123/cover.jpg'
  );
});

test('estimateDataUrlBytes calculates decoded byte count accurately', () => {
  const sample = 'data:image/jpeg;base64,SGVsbG8='; // "Hello" -> 5 bytes
  assert.equal(estimateDataUrlBytes(sample), 5);
});
