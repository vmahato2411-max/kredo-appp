export type ApiKeyGuideTab = 'youtube' | 'instagram';

export interface ApiKeyGuideStep {
  stepNumber: number;
  title: string;
  instruction: string;
  actionUrl: string;
  actionLabel: string;
  expectedFilename: string;
  imageUrl: string | null;
  highlightSnippet?: string;
}

export interface ApiKeyGuideConfig {
  id: ApiKeyGuideTab;
  tabLabel: string;
  heading: string;
  subtitle: string;
  keyFormatHint: string;
  steps: ApiKeyGuideStep[];
}

export const API_KEY_GUIDES: Record<ApiKeyGuideTab, ApiKeyGuideConfig> = {
  youtube: {
    id: 'youtube',
    tabLabel: 'YouTube Data API v3',
    heading: 'Get your YouTube Data API v3 Key',
    subtitle:
      'Free Google Cloud quota (10,000 units/day). Follow these 9 steps to enable the API and copy your restricted AIza key.',
    keyFormatHint: 'AIzaSy...',
    steps: [
      {
        stepNumber: 1,
        title: 'Open the Google Cloud Menu',
        instruction:
          'Open Google Cloud Console, choose or create a project in the top bar (e.g. "My First Project"), and click the top-left menu icon (☰).',
        actionUrl: 'https://console.cloud.google.com/',
        actionLabel: 'Open Google Cloud Console',
        expectedFilename: 'yt-1-menu.png',
        imageUrl: '/assets/aistudio/image__2__52925e82.png',
      },
      {
        stepNumber: 2,
        title: 'Open APIs & Services → Library',
        instruction:
          'Hover over "APIs & Services" in the left navigation drawer and click "Library" to browse Google APIs.',
        actionUrl: 'https://console.cloud.google.com/apis/library',
        actionLabel: 'Open API Library',
        expectedFilename: 'yt-2-library.png',
        imageUrl: '/assets/aistudio/image__3__acaccb90.png',
      },
      {
        stepNumber: 3,
        title: 'Search for YouTube Data API v3',
        instruction:
          'Type "Youtube" into the API Library search bar and select "youtube data api v3" from the matching suggestions.',
        actionUrl: 'https://console.cloud.google.com/apis/library',
        actionLabel: 'Search API Library',
        expectedFilename: 'yt-3-search-youtube.png',
        imageUrl: '/assets/aistudio/image__4__bcaf2978.png',
        highlightSnippet: 'YouTube Data API v3',
      },
      {
        stepNumber: 4,
        title: 'Enable YouTube Data API v3',
        instruction:
          'On the YouTube Data API v3 product details page, click the blue "Enable" button to activate it for your project.',
        actionUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
        actionLabel: 'Open YouTube API Page',
        expectedFilename: 'yt-4-enable-api.png',
        imageUrl: '/assets/aistudio/image__5__ebd0d12e.png',
      },
      {
        stepNumber: 5,
        title: 'Open Credentials',
        instruction:
          'Once the API status shows "Enabled", click "Credentials" in the left sidebar of APIs & Services.',
        actionUrl: 'https://console.cloud.google.com/apis/credentials',
        actionLabel: 'Open Credentials',
        expectedFilename: 'yt-5-open-credentials.png',
        imageUrl: '/assets/aistudio/image__6__9f848cad.png',
      },
      {
        stepNumber: 6,
        title: 'Click + Create Credentials → API key',
        instruction:
          'Click "+ Create credentials" at the top of the Credentials screen and select "API key" from the dropdown list.',
        actionUrl: 'https://console.cloud.google.com/apis/credentials',
        actionLabel: 'Go to Create Credentials',
        expectedFilename: 'yt-6-create-credentials.png',
        imageUrl: '/assets/aistudio/image__7__40bddc38.png',
      },
      {
        stepNumber: 7,
        title: 'Restrict to YouTube Data API v3 & Create',
        instruction:
          'Under API restrictions, filter for "YouTube Data API v3", check the box, click "OK", and then click "Create" at the bottom.',
        actionUrl: 'https://console.cloud.google.com/apis/credentials',
        actionLabel: 'Configure API Key Restrictions',
        expectedFilename: 'yt-7-restrict-and-create.png',
        imageUrl: '/assets/aistudio/image__8__98edf007.png',
        highlightSnippet: 'YouTube Data API v3',
      },
      {
        stepNumber: 8,
        title: 'Copy Your Generated API Key',
        instruction:
          'In the "API key created" panel, click the Copy icon next to "Your API key" and paste it into Kredo.',
        actionUrl: 'https://console.cloud.google.com/apis/credentials',
        actionLabel: 'View Credentials',
        expectedFilename: 'yt-8-copy-created-key.png',
        imageUrl: '/assets/aistudio/image__9__3e096b4e.png',
        highlightSnippet: 'AIza...',
      },
      {
        stepNumber: 9,
        title: 'Copy Your Key Again Later (Optional)',
        instruction:
          'If you ever need the key later, click "Show key" on your API key row inside Credentials and copy it from the popup.',
        actionUrl: 'https://console.cloud.google.com/apis/credentials',
        actionLabel: 'Open Saved Credentials',
        expectedFilename: 'yt-9-show-key-anytime.png',
        imageUrl: '/assets/aistudio/image__10__e38e9779.png',
        highlightSnippet: 'AIza...',
      },
    ],
  },
  instagram: {
    id: 'instagram',
    tabLabel: 'Instagram (RapidAPI)',
    heading: 'Get your Instagram RapidAPI Key',
    subtitle:
      'Find instagram-scraper-stable-api on RapidAPI, subscribe to the free Basic tier, and copy your x-rapidapi-key header.',
    keyFormatHint: 'x-rapidapi-key',
    steps: [
      {
        stepNumber: 1,
        title: 'Search for Instagram Scraper Stable API',
        instruction:
          'Sign in to RapidAPI, click the top "Search APIs" bar (Ctrl+K), and search for "instagram-scraper-stable-api".',
        actionUrl: 'https://rapidapi.com/hub',
        actionLabel: 'Open RapidAPI Search',
        expectedFilename: 'ig-1-search-api.webp',
        imageUrl: '/assets/aistudio/789eb143-95f3-4cc5-b536-acc91faf1833_a37a2b1c.webp',
        highlightSnippet: 'instagram-scraper-stable-api',
      },
      {
        stepNumber: 2,
        title: 'Subscribe to the Free Tier',
        instruction:
          'Open the Instagram Scraper Stable API page, switch to the "Pricing" tab, and click "Subscribe to Test" on the Free ($0.00/mo) plan.',
        actionUrl: 'https://rapidapi.com/thekirtan/api/instagram-scraper-stable-api/pricing',
        actionLabel: 'Open RapidAPI Pricing',
        expectedFilename: 'ig-2-subscribe.png',
        imageUrl: null,
        highlightSnippet: 'Subscribe to Test ($0.00 / mo)',
      },
      {
        stepNumber: 3,
        title: 'Copy Your X-RapidAPI-Key',
        instruction:
          'On the "Endpoints" tab, check the Code Snippets panel (or Header Parameters) and copy the string next to "--header \'x-rapidapi-key: ...\'", then paste it into Kredo.',
        actionUrl: 'https://rapidapi.com/thekirtan/api/instagram-scraper-stable-api',
        actionLabel: 'Open RapidAPI Endpoints',
        expectedFilename: 'ig-3-copy-key.webp',
        imageUrl: '/assets/aistudio/f8faf7e0-006f-4580-b1b3-c2f8e55ff069_c5ed3bb3.webp',
        highlightSnippet: 'x-rapidapi-key',
      },
    ],
  },
};
