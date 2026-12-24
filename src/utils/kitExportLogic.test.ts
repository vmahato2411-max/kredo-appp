import test from 'node:test';
import assert from 'node:assert/strict';
import { CreatorProfile } from '../types/kredo';
import {
  formatPdfPrice,
  getPublicKitUrl,
  getTopPlatformStat,
  parseCompactReach,
} from './kitExportLogic';

function makeCreator(overrides: Partial<CreatorProfile> = {}): CreatorProfile {
  return {
    id: 'uid-1',
    ownerUid: 'uid-1',
    slug: 'aadil_2026',
    name: 'Aadil Khan',
    handle: '@aadil_2026',
    location: 'Mumbai, IN',
    niches: ['Tech', 'AI'],
    bio: 'Creator bio',
    avatarUrl: '',
    totalReach: '420K',
    reachDelta: 'VERIFIED LIVE',
    avgEngagement: '5.4%',
    responseTime: '< 4 hrs',
    syncedAgo: 'JUST NOW',
    bioCode: 'KR-1234ABCD',
    publishPublicKit: true,
    brandDiscovery: true,
    channels: [
      {
        id: 'yt-1',
        platform: 'youtube',
        name: 'YouTube',
        handle: '@aadilyt',
        channelUrl: 'https://youtube.com/@aadilyt',
        labelHandleField: 'CHANNEL HANDLE',
        metric1Label: 'SUBSCRIBERS',
        metric1Value: '310K',
        metric2Label: 'AVG VIEWS',
        metric2Value: '85K',
        footerLabel: 'API + Bio-Code Verified',
        verified: true,
      },
      {
        id: 'ig-1',
        platform: 'instagram',
        name: 'Instagram',
        handle: '@aadilig',
        channelUrl: 'https://instagram.com/aadilig',
        labelHandleField: 'CREATOR HANDLE',
        metric1Label: 'FOLLOWERS',
        metric1Value: '110K',
        metric2Label: 'ENG. RATE',
        metric2Value: '5.8%',
        footerLabel: 'API + Bio-Code Verified',
        verified: true,
      },
    ],
    packages: [
      {
        id: 'pkg-1',
        title: 'YouTube Integration',
        description: '60s mention',
        priceInr: 45000,
        priceUsd: 540,
      },
    ],
    audienceLocations: [],
    audienceAges: [],
    caseStudies: [],
    ...overrides,
  };
}

test('getPublicKitUrl builds clean public profile link', () => {
  assert.equal(
    getPublicKitUrl('@aadil_2026', 'https://kredo.so/'),
    'https://kredo.so/p/aadil_2026'
  );
});

test('formatPdfPrice uses ASCII-safe INR/USD labels for jsPDF', () => {
  assert.equal(formatPdfPrice(45000, 540, 'INR'), 'INR 45,000');
  assert.equal(formatPdfPrice(45000, 540, 'USD'), 'USD $540');
});

test('parseCompactReach parses K/M/B suffixes accurately', () => {
  assert.equal(parseCompactReach('1.2M'), 1_200_000);
  assert.equal(parseCompactReach('310K'), 310_000);
  assert.equal(parseCompactReach('950'), 950);
});

test('getTopPlatformStat prioritizes verified channel with highest reach', () => {
  const creator = makeCreator();
  const top = getTopPlatformStat(creator);
  assert.equal(top.platformLabel, 'YouTube');
  assert.equal(top.metricValue, '310K');
  assert.equal(top.metricLabel, 'SUBSCRIBERS');
  assert.equal(top.verified, true);
});
