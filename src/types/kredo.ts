export type CurrencyMode = 'INR' | 'USD';

export type AppView = 'landing' | 'discover' | 'kit' | 'studio';

export type StudioTab = 'studio' | 'inquiries' | 'rate-card' | 'profile';

export type PlatformKind = 'youtube' | 'instagram' | 'discord';

export interface PlatformConnection {
  id: string;
  platform: PlatformKind;
  name: string;
  handle: string;
  channelUrl?: string;
  labelHandleField: string;
  metric1Label: string;
  metric1Value: string;
  metric2Label: string;
  metric2Value: string;
  footerLabel: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedHandle?: string;
  verifiedUid?: string;
  verificationVersion?: number;
  verificationMethod?: string;
  ownershipStatus?: string;
  lastSyncedAt?: string;
  channelTitle?: string;
  videoCount?: number;
  serverName?: string;
  guildDescription?: string;
  serverIconUrl?: string;
  totalMembers?: number;
  onlineMembers?: number;
  subscribers?: number | null;
  hiddenSubscriberCount?: boolean;
  engagementRate?: number | null;
  postsSampled?: number;
  engagementBasis?: 'views' | 'followers' | 'active_online';
  engagementNote?: string;
  activeRate?: number;
}

export interface RatePackage {
  id: string;
  title: string;
  description: string;
  priceInr: number;
  priceUsd: number;
}

export interface CaseStudy {
  id: string;
  brand: string;
  title: string;
  views: string;
  ctr: string;
  imageUrl: string;
  imageAlt: string;
  deliverables: string;
  summary: string;
  campaignDate: string;
}

export interface AudienceLocation {
  country: string;
  percentage: number;
  highlight?: boolean;
}

export interface AudienceAgeGroup {
  range: string;
  percentage: number;
  highlight?: boolean;
}

export interface CreatorProfile {
  id: string;
  ownerUid: string;
  slug: string;
  name: string;
  handle: string;
  location: string;
  niches: string[];
  bio: string;
  avatarUrl: string;
  totalReach: string;
  reachDelta: string;
  avgEngagement: string;
  responseTime: string;
  syncedAgo: string;
  bioCode: string;
  publishPublicKit: boolean;
  brandDiscovery: boolean;
  channels: PlatformConnection[];
  packages: RatePackage[];
  audienceLocations: AudienceLocation[];
  audienceAges: AudienceAgeGroup[];
  caseStudies: CaseStudy[];
}

export type InquiryStatus =
  | 'new'
  | 'reviewing'
  | 'replied'
  | 'accepted'
  | 'declined'
  | 'closed';

export interface BrandInquiry {
  id: string;
  kitId: string;
  senderUid: string;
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
  creatorResponse?: string;
  internalNotes?: string;
  createdAt: string;
  createdAtIso?: string;
  status: InquiryStatus;
}
