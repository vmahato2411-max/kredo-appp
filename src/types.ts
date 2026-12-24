export type AppRoute =
  | '/'
  | '/onboarding'
  | '/dashboard'
  | '/discover'
  | '/brand/saved'
  | '/inquiries'
  | '/media-kit/edit'
  | '/media-kit/preview'
  | '/portfolio'
  | '/integrations'
  | '/settings'
  | '/early-access'
  | '/login'
  | '/signin'
  | '/signup'
  | '/admin/diagnostics'
  | '/privacy'
  | '/terms'
  | '/contact'
  | '/help'
  | '/maintenance'
  | `/p/${string}`
  | `/profile/${string}`
  | `/discover/profile/${string}`;

export type CoverMediaType = 'photo' | 'video' | 'gradient';
export type CoverHeightMode = 'standard' | 'cinematic';
export type CoverPosition = 'center' | 'top' | 'bottom';

export interface CoverHeaderMedia {
  type: CoverMediaType;
  sourceUrl?: string;
  presetId?: string;
  heightMode?: CoverHeightMode;
  position?: CoverPosition;
  overlayOpacity?: number;
  altText?: string;
}

export interface PublicSocialPlatform {
  platform: string;
  handle: string;
  label: string;
  url?: string;
  channelUrl?: string;
  followers?: string;
  subscribers?: string | number | null;
  engagement?: string;
  avgViews?: string;
  reach?: string;
  period?: string;
  lastSynced?: string;
  lastSyncedAt?: string;
  sourceLabel?: string;
  isVerified?: boolean;
  isPlatformVerified?: boolean;
  bioCodeVerified?: boolean;
  ownershipStatus?: 'unverified' | 'public_stats' | 'ownership_verified' | 'indeterminate' | string;
  verificationState?: 'unverified' | 'public_stats' | 'ownership_verified' | 'indeterminate' | string;
  verificationVersion?: number;
  verifiedHandle?: string;
  verifiedUid?: string;
  verifiedAt?: string;
  ownerUid?: string;
  isDemo?: boolean;
  verificationMethod?: 'youtube_api_v3' | 'video_proof' | 'creator-provided' | string;
  proofVideoUrl?: string;
  proofVideoType?: 'base64' | 'external' | string;
  proofSubmittedAt?: string;
  channelTitle?: string;
  videoCount?: number | string;
  totalViews?: string;
  inviteCode?: string;
  serverName?: string;
  guildDescription?: string;
  serverIconUrl?: string;
  totalMembers?: number;
  onlineMembers?: number;
  hiddenSubscriberCount?: boolean;
  engagementRate?: number | null;
  postsSampled?: number;
  engagementBasis?: 'views' | 'followers' | 'active_online';
  engagementNote?: string;
  activeRate?: number;
}

export interface PublicAudienceData {
  topLocations?: { name: string; percentage: number }[];
  ageRanges?: { label: string; percentage: number }[];
  genderDistribution?: { label: string; percentage: number }[];
  languages?: string[];
  interests?: string[];
}

export interface CreatorPublicDoc {
  uid: string;
  username: string;
  displayName: string;
  profilePhoto: string;
  profilePhotoUrl?: string;
  bio: string;
  location: string;
  categories: string[];
  publicSocialLinks: PublicSocialPlatform[];
  publicServices: ServicePackage[];
  publicRates: Record<string, string>;
  publicPortfolio: PortfolioItem[];
  publicPartnerships: string[];
  publicAudience?: PublicAudienceData;
  visibleSections: string[];
  published: boolean;
  discoveryOptIn?: boolean;
  handleVerificationCode?: string;
  handleVerificationStatus?: 'unverified' | 'bio_code_claimed' | 'platform_verified' | string;
  availability?: 'Available for Q4' | 'Booking 2026' | 'Selective Partnerships' | 'Immediate Start' | string;
  avgEngagementRate?: string;
  startingRate?: string;
  totalFollowers?: string;
  isPlatformVerified?: boolean;
  coverImage?: string;
  coverHeaderMedia?: CoverHeaderMedia;
  lastUpdatedAt: string;
}

export interface BrandShortlist {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedCreator {
  id: string; // matches creator uid or username
  creatorUid: string;
  username: string;
  displayName: string;
  profilePhoto: string;
  location: string;
  categories: string[];
  startingRate?: string;
  platforms: string[];
  shortlistGroup?: string;
  privateNotes?: string;
  savedAt: string;

  // Comparison fields
  availability?: string;
  avgEngagementRate?: string;
  avgViews?: string;
  topAudienceLocation?: string;
  platformBreakdown?: {
    platform: string;
    label: string;
    followersOrSubscribers: string;
    engagement?: string;
    avgViews?: string;
    sourceLabel?: string;
  }[];
  servicesSummary?: string[];
  lastUpdatedAt?: string;
  dataSourceLabel?: string;
}

export type InquiryStatus = 'new' | 'reviewing' | 'replied' | 'declined' | 'closed' | 'accepted' | 'counter_offered' | 'in_discussion';

export interface BrandInquiry {
  id?: string;
  creatorId: string;
  creatorUid?: string;
  creatorUsername: string;
  brandName: string;
  brandEmail: string;
  contactPerson?: string;
  brandWebsite?: string;
  brandUid?: string;
  campaignType: string;
  packageTitle?: string;
  platformsRequested?: string[];
  deliverables: string;
  budgetRange: string;
  budget?: string;
  timeline: string;
  usageRights?: string;
  exclusivityRequirements?: string;
  message: string;
  status: InquiryStatus;
  creatorResponse?: string;
  counterOfferNote?: string;
  counterRate?: string;
  internalNotes?: string;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatorProfile {
  displayName: string;
  handle: string;
  location: string;
  email: string;
  bio: string;
  website: string;
  avatar: string;
  avatarUrl?: string;
  profilePhoto?: string;
  profilePhotoUrl?: string;
  photoStoragePath?: string;
  category?: string;
  categories: string[];
  audienceDemographics?: PublicAudienceData | null;
  isPlatformVerified?: boolean;
  profilePhotoPath?: string;
  startingRate?: string;
  discoveryOptIn?: boolean;
  handleVerificationCode?: string;
  handleVerificationStatus?: 'unverified' | 'bio_code_claimed' | 'platform_verified' | string;
  coverImage?: string;
  coverHeaderMedia?: CoverHeaderMedia;
}

export type SectionType =
  | 'profile'
  | 'social_stats'
  | 'demographics'
  | 'rates'
  | 'portfolio'
  | 'partnerships'
  | 'testimonials'
  | 'contact'
  | 'custom';

export interface KitSection {
  id: string;
  title: string;
  statusLabel: string;
  type: SectionType;
  visible: boolean;
  order: number;
}

export type PlatformType = 'instagram' | 'tiktok' | 'youtube' | 'twitch' | 'substack' | 'pinterest' | string;

export type IntegrationStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'denied'
  | 'error'
  | 'rate-limited';

export type IntegrationDataSource =
  | 'platform-verified'
  | 'creator-provided'
  | 'demo-sandbox';

export interface MetricVisibilitySettings {
  showFollowers: boolean;
  showEngagement: boolean;
  showAvgViews: boolean;
  showRecentVideos?: boolean;
}

export interface PlatformMetrics {
  followers?: string;
  engagement?: string;
  avgViews?: string;
  videoCount?: number;
}

export interface PlatformIntegration {
  id: string;
  name: string;
  platform?: string;
  icon?: string;
  handle?: string;
  channelId?: string;
  url?: string;
  channelUrl?: string;
  apiVersion: string;
  connected: boolean;
  status: IntegrationStatus;
  lastSynced: string | null;
  lastSyncedAt?: string;
  enabled?: boolean;
  dataSource?: IntegrationDataSource;
  isVerified?: boolean;
  isPlatformVerified?: boolean;
  bioCodeVerified?: boolean;
  ownershipStatus?: 'unverified' | 'public_stats' | 'ownership_verified' | 'indeterminate' | string;
  verificationState?: 'unverified' | 'public_stats' | 'ownership_verified' | 'indeterminate' | string;
  verificationVersion?: number;
  verifiedHandle?: string;
  verifiedUid?: string;
  verifiedAt?: string;
  ownerUid?: string;
  verificationMethod?: 'youtube_api_v3' | 'video_proof' | 'creator-provided' | string;
  proofVideoUrl?: string;
  proofVideoType?: 'base64' | 'external' | string;
  proofSubmittedAt?: string;
  channelTitle?: string;
  videoCount?: number | string;
  youtubeApiKey?: string;
  followers?: string;
  subscribers?: string | number | null;
  totalViews?: string;
  engagement?: string;
  reachOrViews?: string;
  secondaryMetricLabel?: string;
  secondaryMetricValue?: string;
  inviteCode?: string;
  serverName?: string;
  guildDescription?: string;
  serverIconUrl?: string;
  totalMembers?: number;
  onlineMembers?: number;
  hiddenSubscriberCount?: boolean;
  engagementRate?: number | null;
  postsSampled?: number;
  engagementBasis?: 'views' | 'followers' | 'active_online';
  engagementNote?: string;
  activeRate?: number;
  metrics?: PlatformMetrics;
  visibleMetrics?: MetricVisibilitySettings;
  quotaUsedToday?: number;
  rateLimitResetTime?: string | null;
}

export type PricingType = 'exact' | 'starting' | 'range' | 'custom' | 'hidden';

export interface ServicePackage {
  id: string;
  title: string;
  description: string;
  price: string;
  pricingType?: PricingType;
  badge?: string;
  deliverables?: string;
}

export type CampaignObjective =
  | 'Brand Awareness'
  | 'Product Launch'
  | 'Direct Conversions / Sales'
  | 'UGC Asset Creation'
  | 'App Installs'
  | string;

export type CaseStudyPlatform =
  | 'Instagram'
  | 'YouTube'
  | 'TikTok'
  | 'Multi-Platform'
  | 'UGC'
  | string;

export interface MetricOutcome {
  label: string;
  value: string;
}

export interface PortfolioItem {
  id: string;
  // Metric-Backed Brand Collaboration Case Study Fields
  brandName?: string;
  campaignTitle?: string;
  campaignObjective?: CampaignObjective;
  platform?: CaseStudyPlatform;
  deliverables?: string;
  keyMetrics?: MetricOutcome[];
  creatorCommentary?: string;
  campaignDate?: string;
  externalLink?: string;
  dataSourceLabel?: 'Creator provided' | 'Campaign result' | 'Demo data' | string;
  coverImageUrl?: string;

  // Legacy / convenience aliases for complete backward compatibility
  title: string;
  client?: string;
  brand?: string;
  type?: string;
  imageUrl?: string;
  storagePath?: string;
  metrics?: string;
  deliverable?: string;
  summary?: string;
  reach?: string;
  engagementRate?: string;
  category?: string;
  date?: string;
  caseStudyUrl?: string;
  description?: string;
}

export interface DemographicData {
  ageGroups: { label: string; percentage: number; colorClass: string }[];
  countries: { name: string; percentage: number }[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
