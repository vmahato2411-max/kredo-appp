export interface ThirdPartyServiceEntry {
  name: string;
  provider: string;
  purpose: string;
  dataProcessed: string;
  category: 'Essential Infrastructure' | 'Public Verification API' | 'Typography';
}

export const LEGAL_CONFIG = {
  brandName: 'Kredo',
  domain: 'kredo.so',
  policyEffectiveDate: 'December 16, 2026',
  legalEntityName: 'Kredo',
  entityType: 'Sole Proprietorship',
  registrationNumber: 'Not applicable',
  registeredAddress: 'Jamshedpur, Jharkhand, India',
  supportEmail: 'kredo.mediakit@gmail.com',
  supportPhone: '',
  workingHours: 'Mon–Fri, 10:00 AM – 6:30 PM IST',
  jurisdictionCity: 'Jamshedpur, Jharkhand, India',
  grievanceOfficer: {
    name: 'Vedansh Mahato',
    designation: 'Grievance Officer (IT Act, 2000 & DPDP Act, 2023)',
    email: 'kredo.mediakit@gmail.com',
    phone: '',
    address: 'Jamshedpur, Jharkhand, India',
    workingHours: 'Mon–Fri, 10:00 AM – 6:30 PM IST',
    acknowledgementSla: '48 hours from receipt of complaint',
    resolutionSla: 'Within 15 days (or as prescribed under IT Rules, 2021 & DPDP Act, 2023)',
  },
  gstDisclosure:
    'All paid plan rates are listed transparently in INR (₹) and USD ($). Where GST applies to Indian billing addresses, 18% GST will be itemized clearly prior to checkout. Kredo charges 0% commission on direct brand deals.',
  refundTimeline: '5–7 business days to the original payment method',
  activeThirdPartyServices: [
    {
      name: 'Firebase Authentication, Cloud Firestore & Storage',
      provider: 'Google LLC',
      purpose: 'Account login, workspace UID isolation, creator kit persistence, and media uploads',
      dataProcessed: 'Email, display name, creator profile data, uploaded images, brand inquiry briefs',
      category: 'Essential Infrastructure',
    },
    {
      name: 'YouTube Data API v3',
      provider: 'Google LLC',
      purpose: 'One-time Bio-Code verification and public channel follower/view sync',
      dataProcessed: 'Public YouTube handle, channel description, public subscriber/view counts',
      category: 'Public Verification API',
    },
    {
      name: 'Instagram Public Profile Lookup (via RapidAPI)',
      provider: 'RapidAPI / Public Profile Endpoints',
      purpose: 'One-time Bio-Code verification and public follower count sync',
      dataProcessed: 'Public Instagram handle, public biography text, public follower count',
      category: 'Public Verification API',
    },
    {
      name: 'Discord Public Invite API',
      provider: 'Discord Inc.',
      purpose: 'One-time Bio-Code verification and public server member count sync',
      dataProcessed: 'Public Discord invite code, server name/description, approximate member count',
      category: 'Public Verification API',
    },
    {
      name: 'Google Fonts',
      provider: 'Google LLC',
      purpose: 'Serving typography families (Space Grotesk, Plus Jakarta Sans, JetBrains Mono)',
      dataProcessed: 'Standard browser HTTP font stylesheet request (no tracking cookies)',
      category: 'Typography',
    },
  ] satisfies ThirdPartyServiceEntry[],
} as const;
