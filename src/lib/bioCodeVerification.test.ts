import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generate8CharBioCode,
  formatVerificationMetricCount,
  normalizePlatformSlug,
  normalizeDiscordInviteCode,
  matchesCreatorBioCode,
  extractInstagramBioAndCheckCode,
  extractInstagramFollowers,
  extractInstagramPostAndEngagement,
  extractYouTubeLookup,
  computeYouTubeUploadsTelemetry,
} from './bioCodeVerification.ts';
import {
  findUndefinedFieldPaths,
  removeUndefinedRecursively,
  ALLOWED_PUBLIC_FIELDS,
} from './cleanPayload';

test('generate8CharBioCode creates deterministic KR-XXXXXXXX codes', () => {
  const code1 = generate8CharBioCode('uid-alpha-1', 'creator_one');
  const code2 = generate8CharBioCode('uid-alpha-1', '@creator_one');
  const code3 = generate8CharBioCode('uid-beta-2', 'creator_one');

  assert.match(code1, /^KR-[A-Z2-9]{8}$/);
  assert.equal(code1, code2);
  assert.notEqual(code1, code3);
});

test('normalizePlatformSlug and normalizeDiscordInviteCode normalize URLs, @ prefixes, and query params', () => {
  assert.equal(normalizePlatformSlug('https://www.youtube.com/@TechCreator/'), 'techcreator');
  assert.equal(normalizePlatformSlug('https://instagram.com/veda9sh_24/'), 'veda9sh_24');
  assert.equal(normalizePlatformSlug('instagram.com/veda9sh_24/?igsh=xyz123'), 'veda9sh_24');
  assert.equal(normalizePlatformSlug('@creator.handle/'), 'creator.handle');
  assert.equal(normalizeDiscordInviteCode('https://discord.gg/MyGuild123?utm=1'), 'MyGuild123');
  assert.equal(normalizePlatformSlug('   '), '');
  assert.equal(normalizeDiscordInviteCode('   '), '');
});

test('matchesCreatorBioCode matches case-insensitively across newlines, stray spaces, and unicode formatting', () => {
  const code = generate8CharBioCode('uid-1', 'vedansh');
  const suffix = code.slice(3);
  assert.equal(matchesCreatorBioCode(`Tech creator | ${code} | India`, code), true);
  assert.equal(matchesCreatorBioCode(`Line 1\nbio code:\u200B ${code.toLowerCase()}\nLine 3`, code), true);
  assert.equal(matchesCreatorBioCode(`KR- ${suffix.slice(0, 4).toLowerCase()} ${suffix.slice(4)}`, code), true);
  assert.equal(matchesCreatorBioCode(`bio without token`, code), false);
});

test('formatVerificationMetricCount formats small accounts exactly and thousands/millions cleanly', () => {
  assert.equal(formatVerificationMetricCount(136), '136');
  assert.equal(formatVerificationMetricCount(999), '999');
  assert.equal(formatVerificationMetricCount(1000), '1K');
  assert.equal(formatVerificationMetricCount(14500), '14.5K');
  assert.equal(formatVerificationMetricCount(1250000), '1.3M');
  assert.equal(formatVerificationMetricCount(0), '0');
});

test('extractYouTubeLookup supports @handles, URLs, and UC channel IDs', () => {
  assert.deepEqual(extractYouTubeLookup('https://www.youtube.com/@MKBHD'), {
    type: 'handle',
    value: 'mkbhd',
    lockKey: 'mkbhd',
  });
  assert.deepEqual(extractYouTubeLookup('https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ'), {
    type: 'id',
    value: 'UCBJycsmduvYEL83R_U4JriQ',
    lockKey: 'ucbjycsmduvyel83r_u4jriq',
  });
  assert.deepEqual(extractYouTubeLookup('UCBJycsmduvYEL83R_U4JriQ'), {
    type: 'id',
    value: 'UCBJycsmduvYEL83R_U4JriQ',
    lockKey: 'ucbjycsmduvyel83r_u4jriq',
  });
});

test('computeYouTubeUploadsTelemetry computes exact avgViews and ER by views, and null for 0 uploads', () => {
  assert.deepEqual(computeYouTubeUploadsTelemetry([]), {
    avgViews: 0,
    formattedAvgViews: '0',
    engagementRate: null,
    postsSampled: 0,
    engagementBasis: 'views',
    engagementNote: 'No public uploads yet',
  });

  const telemetry = computeYouTubeUploadsTelemetry([
    { statistics: { viewCount: '10000', likeCount: '400', commentCount: '50' } },
    { statistics: { viewCount: '20000', likeCount: '700', commentCount: '100' } },
  ]);
  // avgViews = (10000 + 20000) / 2 = 15000 -> '15K'
  // ER = (1100 + 150) / 30000 * 100 = 4.1666 -> 4.17
  assert.equal(telemetry.avgViews, 15000);
  assert.equal(telemetry.formattedAvgViews, '15K');
  assert.equal(telemetry.engagementRate, 4.17);
  assert.equal(telemetry.postsSampled, 2);
  assert.equal(telemetry.engagementBasis, 'views');
  assert.equal(telemetry.engagementNote, undefined);
});

test('extractInstagramBioAndCheckCode finds code in biography, external_url, and bio_links', () => {
  const code = 'KR-ABCD2345';
  const found = extractInstagramBioAndCheckCode(
    { data: { user: { biography: `Hardware & setups · ${code.toLowerCase()}` } } },
    code
  );
  assert.equal(found.matched, true);
  assert.match(found.bioText, /kr-abcd2345/i);

  const inExternalUrl = extractInstagramBioAndCheckCode(
    { data: { user: { biography: 'Creator profile', external_url: `https://kredo.so/?code=${code.toLowerCase()}` } } },
    code
  );
  assert.equal(inExternalUrl.matched, true);

  const inBioLinks = extractInstagramBioAndCheckCode(
    { user: { biography: 'Creator profile', bio_links: [{ title: 'Media Kit', url: `https://kredo.so/${code}` }] } },
    code
  );
  assert.equal(inBioLinks.matched, true);

  const missing = extractInstagramBioAndCheckCode(
    { data: { user: { biography: 'Hardware & setups only' } } },
    code
  );
  assert.equal(missing.matched, false);
});

test('extractInstagramFollowers reads follower_count safely', () => {
  const res = extractInstagramFollowers({
    data: { user: { pk: '9911', follower_count: 136 } },
  });
  assert.equal(res.profileExists, true);
  assert.equal(res.count, 136);
});

test('extractInstagramPostAndEngagement returns null with explanatory notes when uncomputable and computes ER by followers across 3+ valid posts', () => {
  assert.deepEqual(
    extractInstagramPostAndEngagement({ media_count: 0 }, 136),
    {
      postCount: 0,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Requires 3+ public posts',
    }
  );
  assert.deepEqual(
    extractInstagramPostAndEngagement({ media_count: 12 }, 136),
    {
      postCount: 12,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 0,
      engagementBasis: 'followers',
      engagementNote: 'Profile-only API response (posts unavailable)',
    }
  );
  assert.deepEqual(
    extractInstagramPostAndEngagement(
      { media_count: 2, posts: [{ like_count: 10, comment_count: 2 }, { like_count: 12, comment_count: 1 }] },
      200
    ),
    {
      postCount: 2,
      engagementRate: null,
      engagementRateLabel: null,
      postsSampled: 2,
      engagementBasis: 'followers',
      engagementNote: 'Requires 3+ public posts',
    }
  );

  // Skips hidden/negative likes (-1) and computes ER across 3 valid posts
  const validRes = extractInstagramPostAndEngagement(
    {
      media_count: 8,
      edge_owner_to_timeline_media: {
        edges: [
          { node: { edge_liked_by: { count: -1 }, edge_media_to_comment: { count: 4 } } },
          { node: { edge_liked_by: { count: 40 }, edge_media_to_comment: { count: 5 } } },
          { node: { edge_liked_by: { count: 50 }, edge_media_to_comment: { count: 5 } } },
          { node: { edge_liked_by: { count: 45 }, edge_media_to_comment: { count: 5 } } },
        ],
      },
    },
    1000
  );
  // Sum = (40+5) + (50+5) + (45+5) = 150; (150 / (3 * 1000)) * 100 = 5.00
  assert.deepEqual(validRes, {
    postCount: 8,
    engagementRate: 5,
    engagementRateLabel: '5%',
    postsSampled: 3,
    engagementBasis: 'followers',
    engagementNote: undefined,
  });
});

test('removeUndefinedRecursively strips nested undefined fields without mutating input', () => {
  const raw = {
    uid: 'u1',
    location: undefined,
    nested: { a: 1, b: undefined },
    list: ['ok', undefined, { x: 2, y: undefined }],
  };
  const paths = findUndefinedFieldPaths(raw);
  assert.deepEqual(paths, ['location', 'nested.b', 'list.1', 'list.2.y']);

  const cleaned = removeUndefinedRecursively(raw);
  assert.deepEqual(cleaned, {
    uid: 'u1',
    nested: { a: 1 },
    list: ['ok', { x: 2 }],
  });
  assert.equal(findUndefinedFieldPaths(cleaned).length, 0);
  assert.ok(ALLOWED_PUBLIC_FIELDS.includes('publicSocialLinks'));
});
