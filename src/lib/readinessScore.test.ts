import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateShareReadiness,
  formatSocialChannelUrl,
  isValidSocialUrl,
} from './readinessScore';

test('formatSocialChannelUrl and isValidSocialUrl normalize YouTube, Instagram, and Discord handles', () => {
  const yt = formatSocialChannelUrl('youtube', '@CreatorLab');
  assert.equal(yt, 'https://youtube.com/@CreatorLab');
  assert.equal(isValidSocialUrl(yt, 'youtube'), true);

  const ig = formatSocialChannelUrl('instagram', '@creator.lab');
  assert.equal(ig, 'https://instagram.com/creator.lab');
  assert.equal(isValidSocialUrl(ig, 'instagram'), true);

  const dc = formatSocialChannelUrl('discord', 'discord.gg/creatorlab');
  assert.equal(dc, 'https://discord.gg/creatorlab');
  assert.equal(isValidSocialUrl(dc, 'discord'), true);

  assert.equal(isValidSocialUrl('not-a-url', 'youtube'), false);
});

test('calculateShareReadiness reaches 100 and unlocks discovery when profile is complete', () => {
  const evaluation = calculateShareReadiness(
    {
      displayName: 'Creator One',
      handle: '@creatorone',
      avatarUrl: 'https://example.com/avatar.jpg',
      bio: 'Independent hardware reviewer and creator.',
      category: 'Tech',
    },
    [
      {
        id: 'youtube',
        name: 'YouTube',
        platform: 'YouTube',
        apiVersion: 'v2',
        status: 'connected',
        lastSynced: '2026-12-15',
        connected: true,
        handle: '@creatorone',
        followers: '120K',
        channelUrl: 'https://youtube.com/@creatorone',
      },
    ],
    [
      {
        id: 'pkg-1',
        title: 'Dedicated Integration',
        description: '60s mid-roll integration with tracking link',
        price: '₹45,000',
        deliverables: '60s mid-roll',
      },
    ],
    [
      {
        id: 'cs-1',
        title: 'Launch Review',
        brand: 'AudioBrand',
        metrics: '210K views',
      },
    ],
    true
  );

  assert.equal(evaluation.score, 100);
  assert.equal(evaluation.isDiscoveryEligible, true);
  assert.equal(evaluation.hasValidSocialChannelUrl, true);
});

test('calculateShareReadiness gates discovery below 70% or without social URL', () => {
  const incomplete = calculateShareReadiness(
    {
      displayName: 'New Creator',
      handle: '@newcreator',
      bio: 'Just getting started.',
      category: 'Design',
    },
    [],
    [],
    [],
    false
  );

  assert.equal(incomplete.score, 30);
  assert.equal(incomplete.isDiscoveryEligible, false);
});
