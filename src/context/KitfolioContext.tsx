import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { generate8CharBioCode } from '../lib/bioCodeVerification';
import { ALLOWED_PUBLIC_FIELDS, removeUndefinedRecursively } from '../lib/cleanPayload';
import {
  computeTotalReachLabel,
  computeVerifiedAvgEngagement,
  defaultChannelsFor,
  formatRelativeTime,
  mapDocToCreatorProfile,
  parseNumericPrice,
  sanitizeHandle,
  sanitizeSlug,
} from '../lib/creatorProfileMapper';
import { buildFirestoreErrorInfo, db, OperationType } from '../lib/firebase';
import { formatSocialChannelUrl } from '../lib/readinessScore';
import { logDiagnosticEvent, trackUsageMetric } from '../lib/telemetry';

export { mapDocToCreatorProfile };
import type {
  CreatorPublicDoc,
  PlatformIntegration,
  PortfolioItem,
  PublicSocialPlatform,
  ServicePackage,
} from '../types';
import {
  AudienceAgeGroup,
  AudienceLocation,
  BrandInquiry,
  CaseStudy,
  CreatorProfile,
  InquiryStatus,
  PlatformConnection,
  RatePackage,
} from '../types/kredo';
import { useAuth } from './AuthContext';

export interface CreateKitInput {
  name: string;
  handle: string;
  location: string;
  niches: string[];
  bio: string;
  youtubeHandle?: string;
  instagramHandle?: string;
  discordServer?: string;
  startingInr: number;
}

export interface SubmitInquiryInput {
  kitId: string;
  creatorUsername?: string;
  brandName: string;
  contactEmail: string;
  packageTitle: string;
  campaignType?: string;
  deliverables?: string;
  budgetRange?: string;
  budgetInr: number;
  budgetUsd: number;
  timeline?: string;
  notes: string;
}

export interface UpdateProfileInput {
  name: string;
  handle: string;
  location: string;
  niches: string[];
  bio: string;
  avatarUrl: string;
  totalReach?: string;
  reachDelta?: string;
  avgEngagement?: string;
  responseTime: string;
  audienceLocations: AudienceLocation[];
  audienceAges: AudienceAgeGroup[];
  caseStudies: CaseStudy[];
}

interface KitfolioContextValue {
  publicKits: CreatorProfile[];
  publicKitsLoading: boolean;
  myKit: CreatorProfile | null;
  myKitLoading: boolean;
  myInquiries: BrandInquiry[];
  myInquiriesLoading: boolean;
  refreshPublicKits: () => Promise<void>;
  createMyKit: (input: CreateKitInput) => Promise<CreatorProfile | null>;
  saveChannelsAndBioCode: (payload: {
    channels: PlatformConnection[];
    bioCode: string;
    totalReach?: string;
    avgEngagement?: string;
  }) => Promise<void>;
  savePlatformChanges: (payload: {
    channels: PlatformConnection[];
    bioCode: string;
    totalReach?: string;
    avgEngagement?: string;
  }) => Promise<void>;
  toggleKitSetting: (field: 'publishPublicKit' | 'brandDiscovery') => Promise<void>;
  saveRatePackages: (packages: RatePackage[]) => Promise<void>;
  saveProfileDetails: (input: UpdateProfileInput) => Promise<void>;
  submitBrandInquiry: (input: SubmitInquiryInput) => Promise<void>;
  updateInquiryStatus: (inquiryId: string, status: InquiryStatus) => Promise<void>;
  updateInquiry: (
    inquiryId: string,
    patch: {
      status?: InquiryStatus;
      creatorResponse?: string;
      internalNotes?: string;
    }
  ) => Promise<void>;
}

const KitfolioContext = createContext<KitfolioContextValue | null>(null);


function buildPublicSocialLinks(channels: PlatformConnection[], uid: string): PublicSocialPlatform[] {
  return channels.map((ch) => ({
    platform: ch.platform,
    handle: ch.handle,
    label: ch.name,
    url: ch.channelUrl || (ch.handle ? formatSocialChannelUrl(ch.platform, ch.handle) : ''),
    channelUrl: ch.channelUrl || (ch.handle ? formatSocialChannelUrl(ch.platform, ch.handle) : ''),
    followers: ch.metric1Value,
    avgViews: ch.platform !== 'instagram' ? ch.metric2Value : undefined,
    engagement: ch.platform === 'instagram' ? ch.metric2Value : undefined,
    reach: ch.metric2Value,
    lastSyncedAt: ch.lastSyncedAt,
    sourceLabel: ch.verified ? 'API + Bio-Code Verified' : 'Creator Provided',
    isVerified: ch.verified,
    isPlatformVerified: ch.verified,
    bioCodeVerified: ch.verified,
    ownershipStatus: ch.verified ? 'ownership_verified' : ch.ownershipStatus || 'unverified',
    verificationState: ch.verified ? 'ownership_verified' : ch.ownershipStatus || 'unverified',
    verificationVersion: ch.verified ? 2 : ch.verificationVersion,
    verifiedHandle: ch.verifiedHandle,
    verifiedUid: ch.verified ? ch.verifiedUid || uid : undefined,
    verifiedAt: ch.verifiedAt,
    ownerUid: uid,
    verificationMethod: ch.verificationMethod,
    channelTitle: ch.channelTitle,
    videoCount: ch.videoCount,
    inviteCode: ch.platform === 'discord' ? ch.handle : undefined,
    serverName: ch.serverName,
    guildDescription: ch.guildDescription,
    serverIconUrl: ch.serverIconUrl,
    totalMembers: ch.totalMembers,
    onlineMembers: ch.onlineMembers,
    subscribers: ch.subscribers,
    hiddenSubscriberCount: ch.hiddenSubscriberCount,
    engagementRate: ch.verified ? ch.engagementRate ?? null : null,
    postsSampled: ch.postsSampled,
    engagementBasis: ch.engagementBasis,
    engagementNote: ch.engagementNote,
    activeRate: ch.activeRate,
  }));
}

function buildIntegrationsList(channels: PlatformConnection[], uid: string): PlatformIntegration[] {
  return channels.map((ch) => ({
    id: ch.id,
    name: ch.name,
    platform: ch.platform,
    handle: ch.handle,
    url: ch.channelUrl || (ch.handle ? formatSocialChannelUrl(ch.platform, ch.handle) : ''),
    channelUrl: ch.channelUrl || (ch.handle ? formatSocialChannelUrl(ch.platform, ch.handle) : ''),
    apiVersion: ch.platform === 'youtube' ? 'v3' : ch.platform === 'discord' ? 'v9' : 'rapidapi',
    connected: Boolean(ch.handle),
    status: ch.handle ? 'connected' : 'disconnected',
    lastSynced: ch.lastSyncedAt || null,
    lastSyncedAt: ch.lastSyncedAt,
    dataSource: ch.verified ? 'platform-verified' : 'creator-provided',
    isVerified: ch.verified,
    isPlatformVerified: ch.verified,
    bioCodeVerified: ch.verified,
    ownershipStatus: ch.verified ? 'ownership_verified' : ch.ownershipStatus || 'unverified',
    verificationState: ch.verified ? 'ownership_verified' : ch.ownershipStatus || 'unverified',
    verificationVersion: ch.verified ? 2 : ch.verificationVersion,
    verifiedHandle: ch.verifiedHandle,
    verifiedUid: ch.verified ? ch.verifiedUid || uid : undefined,
    verifiedAt: ch.verifiedAt,
    ownerUid: uid,
    verificationMethod: ch.verificationMethod,
    channelTitle: ch.channelTitle,
    videoCount: ch.videoCount,
    followers: ch.metric1Value,
    engagement:
      ch.platform === 'instagram'
        ? ch.engagementRate !== null && ch.engagementRate !== undefined
          ? `${ch.engagementRate}%`
          : undefined
        : ch.engagementRate !== null && ch.engagementRate !== undefined
        ? `${ch.engagementRate}%`
        : undefined,
    avgViews: ch.platform === 'youtube' ? ch.metric2Value : undefined,
    reachOrViews: ch.platform !== 'instagram' ? ch.metric2Value : undefined,
    inviteCode: ch.platform === 'discord' ? ch.handle : undefined,
    serverName: ch.serverName,
    guildDescription: ch.guildDescription,
    serverIconUrl: ch.serverIconUrl,
    totalMembers: ch.totalMembers,
    onlineMembers: ch.onlineMembers,
    subscribers: ch.subscribers,
    hiddenSubscriberCount: ch.hiddenSubscriberCount,
    engagementRate: ch.verified ? ch.engagementRate ?? null : null,
    postsSampled: ch.postsSampled,
    engagementBasis: ch.engagementBasis,
    engagementNote: ch.engagementNote,
    activeRate: ch.activeRate,
  }));
}

function buildServicePackages(packages: RatePackage[]): {
  services: ServicePackage[];
  rates: Record<string, string>;
  startingRate: string;
} {
  const rates: Record<string, string> = {};
  const services: ServicePackage[] = packages.map((pkg) => {
    rates[pkg.id] = `${pkg.priceInr}|${pkg.priceUsd}`;
    return {
      id: pkg.id,
      title: pkg.title,
      description: pkg.description,
      price: `₹${pkg.priceInr.toLocaleString('en-IN')}`,
      pricingType: 'exact',
      deliverables: pkg.description,
    };
  });
  const minInr = packages.reduce(
    (min, p) => (p.priceInr > 0 && p.priceInr < min ? p.priceInr : min),
    Number.POSITIVE_INFINITY
  );
  const startingRate = Number.isFinite(minInr) ? `₹${minInr.toLocaleString('en-IN')}` : '';
  return { services, rates, startingRate };
}

function buildPortfolioItems(caseStudies: CaseStudy[]): PortfolioItem[] {
  return caseStudies.map((cs) => ({
    id: cs.id,
    title: cs.title,
    brandName: cs.brand,
    campaignTitle: cs.title,
    deliverables: cs.deliverables,
    creatorCommentary: cs.summary,
    campaignDate: cs.campaignDate,
    coverImageUrl: (cs.imageUrl || '').trim().slice(0, 95000),
    keyMetrics: [
      { label: 'Views', value: cs.views },
      { label: 'Outcome', value: cs.ctr },
    ],
  }));
}

function pickAllowedPublicDoc(docData: CreatorPublicDoc): Record<string, unknown> {
  const allowedSet = new Set<string>(ALLOWED_PUBLIC_FIELDS);
  const filtered: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(docData as unknown as Record<string, unknown>)) {
    if (allowedSet.has(key) && val !== undefined) {
      filtered[key] = val;
    }
  }
  return removeUndefinedRecursively(filtered);
}

async function persistCreatorDocuments(uid: string, profile: CreatorProfile, isCreate = false): Promise<void> {
  const nowIso = new Date().toISOString();
  const isVerified = profile.channels.some((c) => c.verified);
  const { services, rates, startingRate } = buildServicePackages(profile.packages);
  const publicSocialLinks = buildPublicSocialLinks(profile.channels, uid);
  const integrations = buildIntegrationsList(profile.channels, uid);
  const portfolio = buildPortfolioItems(profile.caseStudies);
  const publicAudience = {
    topLocations: profile.audienceLocations.map((l) => ({ name: l.country, percentage: l.percentage })),
    ageRanges: profile.audienceAges.map((a) => ({ label: a.range, percentage: a.percentage })),
  };

  const privatePayload = removeUndefinedRecursively({
    uid,
    username: profile.slug,
    displayName: profile.name,
    handle: profile.handle,
    bio: profile.bio,
    location: profile.location,
    profilePhoto: profile.avatarUrl,
    profilePhotoUrl: profile.avatarUrl,
    categories: profile.niches,
    services,
    rates,
    portfolio,
    integrations,
    audienceDemographics: publicAudience,
    publicAudience,
    publishingStatus: profile.publishPublicKit ? 'published' : 'draft',
    discoveryOptIn: profile.brandDiscovery,
    handleVerificationCode: profile.bioCode,
    startingRate,
    reachDelta: profile.reachDelta,
    responseTime: profile.responseTime,
    updatedAt: nowIso,
    ...(isCreate ? { createdAt: nowIso } : {}),
  });

  const publicDoc: CreatorPublicDoc = {
    uid,
    username: profile.slug,
    displayName: profile.name,
    profilePhoto: profile.avatarUrl,
    profilePhotoUrl: profile.avatarUrl,
    bio: profile.bio,
    location: profile.location,
    categories: profile.niches,
    publicSocialLinks,
    publicServices: services,
    publicRates: rates,
    publicPortfolio: portfolio,
    publicPartnerships: profile.caseStudies.map((c) => c.brand).filter(Boolean),
    publicAudience,
    visibleSections: ['profile', 'social_stats', 'demographics', 'rates', 'portfolio', 'contact'],
    published: profile.publishPublicKit,
    discoveryOptIn: profile.brandDiscovery,
    handleVerificationCode: profile.bioCode,
    lastUpdatedAt: nowIso,
  };

  const cleanPublicPayload = pickAllowedPublicDoc(publicDoc);

  await Promise.all([
    setDoc(
      doc(db, 'creator_private', uid),
      {
        ...privatePayload,
        // Clean legacy fields that could otherwise shadow newly persisted values
        publicSocialLinks: deleteField(),
        channels: deleteField(),
        packages: deleteField(),
        caseStudies: deleteField(),
        audienceLocations: deleteField(),
        audienceAges: deleteField(),
        published: deleteField(),
      },
      { merge: true }
    ),
    setDoc(doc(db, 'creator_public', uid), cleanPublicPayload, { merge: true }),
  ]);
}

export function KitfolioProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();

  const [publicKits, setPublicKits] = useState<CreatorProfile[]>([]);
  const [publicKitsLoading, setPublicKitsLoading] = useState(true);

  const [myKit, setMyKit] = useState<CreatorProfile | null>(null);
  const [myKitLoading, setMyKitLoading] = useState(false);

  const [myInquiries, setMyInquiries] = useState<BrandInquiry[]>([]);
  const [myInquiriesLoading, setMyInquiriesLoading] = useState(false);

  const refreshPublicKits = useCallback(async () => {
    setPublicKitsLoading(true);
    try {
      let loaded: CreatorProfile[] = [];
      try {
        const q = query(
          collection(db, 'creator_public'),
          where('published', '==', true),
          where('discoveryOptIn', '==', true),
          limit(50)
        );
        const snapshot = await getDocs(q);
        loaded = snapshot.docs.map((d) =>
          mapDocToCreatorProfile(d.id, d.data() as Record<string, unknown>)
        );
      } catch (primaryErr) {
        // Fallback if composite index is still building in Firebase Console
        logDiagnosticEvent('firestore', 'Discovery composite query fallback', 'warn', primaryErr);
        const fallbackQuery = query(
          collection(db, 'creator_public'),
          where('published', '==', true),
          limit(50)
        );
        const snapshot = await getDocs(fallbackQuery);
        loaded = snapshot.docs
          .map((d) => mapDocToCreatorProfile(d.id, d.data() as Record<string, unknown>))
          .filter((c) => c.brandDiscovery);
      }
      setPublicKits(loaded);
    } catch (error) {
      logDiagnosticEvent(
        'firestore',
        'Failed to list creator_public profiles',
        'warn',
        buildFirestoreErrorInfo(error, OperationType.LIST, 'creator_public')
      );
      setPublicKits([]);
    } finally {
      setPublicKitsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicKits();
  }, [refreshPublicKits]);

  const uid = user?.uid ?? null;
  useEffect(() => {
    if (authLoading) return;
    if (!uid) {
      setMyKit(null);
      setMyKitLoading(false);
      setMyInquiries([]);
      setMyInquiriesLoading(false);
      return;
    }

    setMyKitLoading(true);
    const unsubscribeKit = onSnapshot(
      doc(db, 'creator_private', uid),
      async (snap) => {
        if (snap.exists()) {
          const mapped = mapDocToCreatorProfile(
            snap.id,
            snap.data() as Record<string, unknown>,
            { displayName: user?.displayName, email: user?.email }
          );
          setMyKit(mapped);
          setPublicKits((prev) => {
            const existsInPublic = prev.some((k) => k.id === mapped.id);
            if (mapped.publishPublicKit && mapped.brandDiscovery) {
              return existsInPublic
                ? prev.map((k) => (k.id === mapped.id ? mapped : k))
                : [mapped, ...prev];
            }
            return prev.filter((k) => k.id !== mapped.id);
          });
          setMyKitLoading(false);
          return;
        }

        // Fallback check on creator_public/{uid} for returning accounts
        try {
          const pubSnap = await getDoc(doc(db, 'creator_public', uid));
          if (pubSnap.exists()) {
            const mapped = mapDocToCreatorProfile(
              pubSnap.id,
              pubSnap.data() as Record<string, unknown>,
              { displayName: user?.displayName, email: user?.email }
            );
            setMyKit(mapped);
          } else {
            setMyKit(null);
          }
        } catch {
          setMyKit(null);
        } finally {
          setMyKitLoading(false);
        }
      },
      (error) => {
        setMyKitLoading(false);
        logDiagnosticEvent('firestore', 'Failed to subscribe to creator_private', 'error', error);
      }
    );

    return unsubscribeKit;
  }, [authLoading, uid]);

  useEffect(() => {
    if (authLoading || !uid) {
      setMyInquiries([]);
      setMyInquiriesLoading(false);
      return;
    }

    setMyInquiriesLoading(true);
    const q = query(
      collection(db, 'inquiries'),
      where('creatorId', '==', uid),
      limit(50)
    );
    const allowedStatuses = new Set<InquiryStatus>([
      'new',
      'reviewing',
      'replied',
      'accepted',
      'declined',
      'closed',
    ]);
    const unsubscribeInquiries = onSnapshot(
      q,
      (snapshot) => {
        const items: BrandInquiry[] = snapshot.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const parsedBudget = parseNumericPrice(String(data.budget || data.budgetRange || '0'));
            const rawStatus = String(data.status || 'new') as InquiryStatus;
            const status: InquiryStatus = allowedStatuses.has(rawStatus)
              ? rawStatus
              : rawStatus === ('in_discussion' as string) || rawStatus === ('counter_offered' as string)
              ? 'reviewing'
              : 'new';
            const createdAtIso = typeof data.createdAt === 'string' ? data.createdAt : '';
            return {
              id: d.id,
              kitId: String(data.creatorId || uid),
              senderUid: String(data.brandUid || ''),
              brandName: String(data.brandName || ''),
              contactEmail: String(data.brandEmail || ''),
              packageTitle: String(data.packageTitle || data.campaignType || 'Brand Brief'),
              campaignType: data.campaignType ? String(data.campaignType) : undefined,
              deliverables: data.deliverables ? String(data.deliverables) : undefined,
              budgetRange: data.budgetRange ? String(data.budgetRange) : undefined,
              budgetInr: parsedBudget.inr,
              budgetUsd: parsedBudget.usd,
              timeline: data.timeline ? String(data.timeline) : undefined,
              notes: String(data.message || ''),
              creatorResponse: data.creatorResponse ? String(data.creatorResponse) : undefined,
              internalNotes: data.internalNotes ? String(data.internalNotes) : undefined,
              createdAt: formatRelativeTime(createdAtIso),
              createdAtIso,
              status,
            };
          })
          .sort((a, b) => {
            const ta = Date.parse(a.createdAtIso || '') || 0;
            const tb = Date.parse(b.createdAtIso || '') || 0;
            return tb - ta;
          });
        setMyInquiries(items);
        setMyInquiriesLoading(false);
      },
      (error) => {
        setMyInquiriesLoading(false);
        logDiagnosticEvent(
          'inquiry',
          'Failed to subscribe to inquiries',
          'warn',
          buildFirestoreErrorInfo(error, OperationType.LIST, 'inquiries')
        );
      }
    );

    return unsubscribeInquiries;
  }, [authLoading, uid]);

  const createMyKit = async (input: CreateKitInput): Promise<CreatorProfile | null> => {
    if (!user) return null;
    const emailPrefix = user.email ? user.email.split('@')[0] : '';
    const slug = sanitizeSlug(input.handle || input.name, user.uid, user.displayName || emailPrefix);
    const handle = sanitizeHandle(input.handle || slug, slug, user.uid);
    const bioCode = generate8CharBioCode(user.uid, slug);
    const startingInr = Math.max(1000, Math.min(100000000, Math.round(input.startingInr)));
    const startingUsd = Math.max(20, Math.round(startingInr / 83));

    const channels = defaultChannelsFor(
      slug,
      input.youtubeHandle?.trim() || '',
      input.instagramHandle?.trim() || '',
      input.discordServer?.trim() || ''
    );

    const packages: RatePackage[] = [
      {
        id: `pkg-yt-${Date.now()}`,
        title: 'Dedicated YouTube Integration',
        description: '60–90s narrative segment, pinned UTM link & 30-day exclusivity',
        priceInr: Math.round(startingInr * 1.8),
        priceUsd: Math.round(startingUsd * 1.8),
      },
      {
        id: `pkg-ig-${Date.now() + 1}`,
        title: 'Instagram Reel + 3 Stories',
        description: 'Vertical 4K cut, link sticker sequence & 60-day paid whitelisting',
        priceInr: startingInr,
        priceUsd: startingUsd,
      },
      {
        id: `pkg-bundle-${Date.now() + 2}`,
        title: 'Full Launch Bundle',
        description: 'YouTube integration + Instagram Reel & Stories + Community spotlight',
        priceInr: Math.round(startingInr * 2.4),
        priceUsd: Math.round(startingUsd * 2.4),
      },
    ];

    const profile: CreatorProfile = {
      id: user.uid,
      ownerUid: user.uid,
      slug,
      name: input.name.trim().slice(0, 80) || user.displayName || '',
      handle,
      location: input.location.trim().slice(0, 80),
      niches: input.niches
        .map((n) => n.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 6),
      bio: input.bio.trim().slice(0, 500),
      avatarUrl: (user.photoURL || '').slice(0, 1000),
      totalReach: '0',
      reachDelta: 'LIVE SYNC READY',
      avgEngagement: '—',
      responseTime: '< 4 hrs',
      syncedAgo: 'JUST NOW',
      bioCode,
      publishPublicKit: true,
      brandDiscovery: true,
      channels,
      packages,
      audienceLocations: [],
      audienceAges: [],
      caseStudies: [],
    };

    try {
      await persistCreatorDocuments(user.uid, profile, true);
      trackUsageMetric('creator_kit_initialized');
      setMyKit(profile);
      return profile;
    } catch (error) {
      logDiagnosticEvent('firestore', 'Failed to create creator_private/public docs', 'error', error);
      throw error;
    }
  };

  const saveChannelsAndBioCode = async (payload: {
    channels: PlatformConnection[];
    bioCode: string;
    totalReach?: string;
    avgEngagement?: string;
  }): Promise<void> => {
    if (!user || !myKit) return;
    const sanitizedChannels: PlatformConnection[] = payload.channels.map((ch) =>
      ch.verified
        ? ch
        : {
            ...ch,
            metric1Value: '0',
            metric2Value: '—',
            verified: false,
            engagementRate: null,
            postsSampled: undefined,
            engagementBasis: undefined,
            engagementNote: undefined,
            activeRate: undefined,
            hiddenSubscriberCount: undefined,
            subscribers: undefined,
          }
    );
    const hasVerified = sanitizedChannels.some((c) => c.verified);
    const nextReach = hasVerified ? computeTotalReachLabel(sanitizedChannels, '0') : '0';
    const nextEng = hasVerified ? computeVerifiedAvgEngagement(sanitizedChannels) : '—';
    const updated: CreatorProfile = {
      ...myKit,
      channels: sanitizedChannels,
      bioCode: payload.bioCode.trim().toUpperCase().slice(0, 20),
      totalReach: nextReach,
      avgEngagement: nextEng,
      reachDelta: hasVerified ? 'VERIFIED LIVE' : 'LIVE SYNC READY',
      syncedAgo: 'JUST NOW',
    };
    try {
      await persistCreatorDocuments(user.uid, updated, false);
      setMyKit(updated);
      trackUsageMetric('channels_biocode_saved');
    } catch (error) {
      logDiagnosticEvent('firestore', 'Failed to save verified channels', 'error', error);
      throw error;
    }
  };

  const toggleKitSetting = async (
    field: 'publishPublicKit' | 'brandDiscovery'
  ): Promise<void> => {
    if (!user || !myKit) return;
    const updated: CreatorProfile = {
      ...myKit,
      [field]: !myKit[field],
    };
    try {
      await persistCreatorDocuments(user.uid, updated, false);
      setMyKit(updated);
    } catch (error) {
      logDiagnosticEvent('firestore', `Failed to toggle ${field}`, 'error', error);
      throw error;
    }
  };

  const saveRatePackages = async (packages: RatePackage[]): Promise<void> => {
    if (!user || !myKit) return;
    const sanitized = packages.slice(0, 10).map((pkg) => ({
      id: pkg.id,
      title: pkg.title.trim().slice(0, 120) || 'Brand Package',
      description: pkg.description.trim().slice(0, 240),
      priceInr: Math.max(0, Math.min(100000000, Number(pkg.priceInr) || 0)),
      priceUsd: Math.max(0, Math.min(2000000, Number(pkg.priceUsd) || 0)),
    }));
    const updated: CreatorProfile = { ...myKit, packages: sanitized };
    try {
      await persistCreatorDocuments(user.uid, updated, false);
      setMyKit(updated);
    } catch (error) {
      logDiagnosticEvent('firestore', 'Failed to save rate packages', 'error', error);
      throw error;
    }
  };

  const saveProfileDetails = async (input: UpdateProfileInput): Promise<void> => {
    if (!user || !myKit) return;
    const slug = sanitizeSlug(input.handle || input.name, user.uid);
    const handle = sanitizeHandle(input.handle || slug, slug);
    const hasVerified = myKit.channels.some((c) => c.verified);
    const lockedTotalReach = hasVerified
      ? myKit.totalReach && myKit.totalReach !== '0'
        ? myKit.totalReach
        : computeTotalReachLabel(myKit.channels, '0')
      : '0';
    const computedEng = computeVerifiedAvgEngagement(myKit.channels);
    const lockedAvgEngagement = hasVerified
      ? computedEng !== '—'
        ? computedEng
        : myKit.avgEngagement && myKit.avgEngagement !== '0%'
        ? myKit.avgEngagement
        : '—'
      : '—';

    const updated: CreatorProfile = {
      ...myKit,
      slug,
      name: input.name.trim().slice(0, 80) || myKit.name,
      handle,
      location: input.location.trim().slice(0, 80),
      niches: input.niches
        .map((n) => n.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 6),
      bio: input.bio.trim().slice(0, 500),
      avatarUrl: input.avatarUrl.trim().slice(0, 95000),
      totalReach: lockedTotalReach,
      reachDelta: hasVerified ? 'VERIFIED LIVE' : 'LIVE SYNC READY',
      avgEngagement: lockedAvgEngagement,
      channels: myKit.channels,
      responseTime: input.responseTime.trim().slice(0, 32) || '< 4 hrs',
      syncedAgo: myKit.syncedAgo || 'JUST NOW',
      bioCode: generate8CharBioCode(user.uid, slug),
      audienceLocations: input.audienceLocations.slice(0, 8),
      audienceAges: input.audienceAges.slice(0, 6),
      caseStudies: input.caseStudies.slice(0, 8).map((cs) => ({
        ...cs,
        imageUrl: (cs.imageUrl || '').trim().slice(0, 95000),
      })),
    };
    try {
      await persistCreatorDocuments(user.uid, updated, false);
      setMyKit(updated);
    } catch (error) {
      logDiagnosticEvent('firestore', 'Failed to save profile details', 'error', error);
      throw error;
    }
  };

  const submitBrandInquiry = async (input: SubmitInquiryInput): Promise<void> => {
    const nowIso = new Date().toISOString();
    const safeMessage = input.notes.trim().slice(0, 3000);

    const payload = removeUndefinedRecursively({
      creatorId: input.kitId,
      creatorUid: input.kitId,
      creatorUsername: (input.creatorUsername || 'creator').replace(/^@/, '').slice(0, 64),
      brandName: input.brandName.trim().slice(0, 100),
      brandEmail: input.contactEmail.trim().slice(0, 256),
      brandUid: user?.uid,
      campaignType: (input.campaignType || input.packageTitle || 'Brand Collaboration').trim().slice(0, 100),
      packageTitle: input.packageTitle.trim().slice(0, 200),
      deliverables: (input.deliverables || input.packageTitle || 'Custom Deliverables').trim().slice(0, 500),
      budgetRange: (
        input.budgetRange || `₹${Math.max(0, Math.round(input.budgetInr)).toLocaleString('en-IN')}`
      )
        .trim()
        .slice(0, 100),
      budget: `${Math.max(0, Math.round(input.budgetInr))}|${Math.max(0, Math.round(input.budgetUsd))}`,
      timeline: (input.timeline || 'Flexible').trim().slice(0, 100),
      message: safeMessage,
      status: 'new',
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    try {
        const resp = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await resp.json().catch(() => null);
      if (!resp.ok) {
        throw new Error(result?.error || 'Failed to submit inquiry.');
      };
      trackUsageMetric('brand_inquiry_submitted');
    } catch (error) {
      logDiagnosticEvent(
        'inquiry',
        'Failed to create inquiry',
        'error',
        buildFirestoreErrorInfo(error, OperationType.CREATE, 'inquiries')
      );
      throw error;
    }
  };

  const updateInquiry = async (
    inquiryId: string,
    patch: {
      status?: InquiryStatus;
      creatorResponse?: string;
      internalNotes?: string;
    }
  ): Promise<void> => {
    if (!user) return;
    const sanitizedPatch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (patch.status !== undefined) {
      sanitizedPatch.status = patch.status;
    }
    if (patch.creatorResponse !== undefined) {
      sanitizedPatch.creatorResponse = patch.creatorResponse.trim().slice(0, 2000);
    }
    if (patch.internalNotes !== undefined) {
      sanitizedPatch.internalNotes = patch.internalNotes.trim().slice(0, 2000);
    }

    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), removeUndefinedRecursively(sanitizedPatch));
    } catch (error) {
      logDiagnosticEvent(
        'inquiry',
        'Failed to update inquiry',
        'error',
        buildFirestoreErrorInfo(error, OperationType.UPDATE, `inquiries/${inquiryId}`)
      );
      throw error;
    }
  };

  const updateInquiryStatus = async (
    inquiryId: string,
    status: InquiryStatus
  ): Promise<void> => {
    await updateInquiry(inquiryId, { status });
  };

  return (
    <KitfolioContext.Provider
      value={{
        publicKits,
        publicKitsLoading,
        myKit,
        myKitLoading,
        myInquiries,
        myInquiriesLoading,
        refreshPublicKits,
        createMyKit,
        saveChannelsAndBioCode,
        savePlatformChanges: saveChannelsAndBioCode,
        toggleKitSetting,
        saveRatePackages,
        saveProfileDetails,
        submitBrandInquiry,
        updateInquiryStatus,
        updateInquiry,
      }}
    >
      {children}
    </KitfolioContext.Provider>
  );
}

export function useKitfolio(): KitfolioContextValue {
  const ctx = useContext(KitfolioContext);
  if (!ctx) {
    throw new Error('useKitfolio must be used inside KitfolioProvider');
  }
  return ctx;
}
