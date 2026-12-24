import assert from 'node:assert/strict';
import test from 'node:test';
import { mapDocToCreatorProfile } from './creatorProfileMapper';

test('mapDocToCreatorProfile prefers updated integrations over stale legacy publicSocialLinks on creator_private', () => {
  const mapped = mapDocToCreatorProfile('user_123', {
    username: 'veda9sh',
    displayName: 'Vedansh',
    publishingStatus: 'published',
    published: false,
    discoveryOptIn: true,
    // Legacy stale field left in creator_private from older build
    publicSocialLinks: [
      {
        platform: 'youtube',
        handle: '@alexmorgan',
        isVerified: false,
        followers: '0',
      },
      {
        platform: 'instagram',
        handle: '@alexmorgan',
        isVerified: false,
        followers: '0',
      },
    ],
    // Canonical updated field saved by persistCreatorDocuments
    integrations: [
      {
        id: 'yt-veda9sh',
        platform: 'youtube',
        name: 'YouTube',
        handle: '@veda9sh_yt',
        isVerified: true,
        verifiedHandle: 'veda9sh_yt',
        verifiedUid: 'user_123',
        verificationVersion: 2,
        ownershipStatus: 'ownership_verified',
        followers: '12.4K',
        reachOrViews: '4.8K',
        engagementRate: 3.12,
        postsSampled: 10,
      },
      {
        id: 'ig-veda9sh',
        platform: 'instagram',
        name: 'Instagram',
        handle: '@veda9sh_24',
        isVerified: true,
        verifiedHandle: 'veda9sh_24',
        verifiedUid: 'user_123',
        verificationVersion: 2,
        ownershipStatus: 'ownership_verified',
        followers: '8.6K',
        engagementRate: 4.5,
        postsSampled: 6,
      },
    ],
  });

  const yt = mapped.channels.find((c) => c.platform === 'youtube')!;
  const ig = mapped.channels.find((c) => c.platform === 'instagram')!;

  assert.equal(yt.verified, true);
  assert.equal(yt.handle, '@veda9sh_yt');
  assert.equal(yt.metric1Value, '12.4K');
  assert.equal(yt.metric2Value, '4.8K');
  assert.equal(yt.engagementRate, 3.12);

  assert.equal(ig.verified, true);
  assert.equal(ig.handle, '@veda9sh_24');
  assert.equal(ig.metric1Value, '8.6K');
  assert.equal(ig.metric2Value, '4.5%');

  assert.equal(mapped.totalReach, '21K');
  assert.equal(mapped.publishPublicKit, true);
});

test('mapDocToCreatorProfile strips unverified legacy @alexmorgan handles while keeping user-entered unverified handles', () => {
  const mapped = mapDocToCreatorProfile('user_abc', {
    username: 'creatorx',
    displayName: 'Creator X',
    integrations: [
      {
        platform: 'youtube',
        handle: '@alexmorgan',
        isVerified: false,
      },
      {
        platform: 'instagram',
        handle: '@realhandle',
        isVerified: false,
      },
      {
        platform: 'discord',
        handle: 'myserver',
        isVerified: false,
      },
    ],
  });

  const yt = mapped.channels.find((c) => c.platform === 'youtube')!;
  const ig = mapped.channels.find((c) => c.platform === 'instagram')!;
  const dc = mapped.channels.find((c) => c.platform === 'discord')!;

  assert.equal(yt.handle, '');
  assert.equal(yt.channelUrl, '');
  assert.equal(ig.handle, '@realhandle');
  assert.equal(dc.handle, 'myserver');
});

test('mapDocToCreatorProfile maps creator_public docs using publicSocialLinks cleanly', () => {
  const mapped = mapDocToCreatorProfile('user_pub', {
    username: 'riyatalks',
    displayName: 'Riya',
    published: true,
    publicSocialLinks: [
      {
        platform: 'youtube',
        handle: '@riyatalks',
        isVerified: true,
        followers: '45K',
        avgViews: '18K',
        engagementRate: 4.1,
      },
    ],
  });

  const yt = mapped.channels.find((c) => c.platform === 'youtube')!;
  assert.equal(yt.verified, true);
  assert.equal(yt.handle, '@riyatalks');
  assert.equal(yt.metric1Value, '45K');
  assert.equal(yt.metric2Value, '18K');
  assert.equal(mapped.publishPublicKit, true);
});
