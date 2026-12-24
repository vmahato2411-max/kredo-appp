import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PlatformIcon } from '../components/KredoBrand';
import { KredoHallmark } from '../components/KredoLogo';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { DEMO_CREATOR_DOC } from '../data/demoCreatorKit';
import { formatPrice, getStartingPackagePrice } from '../utils/kitExportLogic';
import { PlatformKind } from '../types/kredo';

export function LandingPage() {
  const { user } = useAuth();
  const { myKit } = useKitfolio();
  const { currency, setCurrency, navigate, pushToast } = useUi();

  const [selectedPlatform, setSelectedPlatform] = useState<PlatformKind>('youtube');

  const sampleChannels = DEMO_CREATOR_DOC.publicSocialLinks;
  const activeSampleChannel =
    sampleChannels.find((c) => c.platform === selectedPlatform) || sampleChannels[0];

  const previewName = myKit?.name || DEMO_CREATOR_DOC.displayName;
  const previewHandle = myKit?.handle || '@aaravbuilds';
  const previewLocation = myKit?.location || DEMO_CREATOR_DOC.location;
  const previewBioCode = myKit?.bioCode || DEMO_CREATOR_DOC.handleVerificationCode || 'KR-DEMO2026';
  const previewReach = myKit?.totalReach && myKit.totalReach !== '0'
    ? myKit.totalReach
    : DEMO_CREATOR_DOC.totalFollowers || '251.6K';

  const previewStarting = myKit
    ? getStartingPackagePrice(myKit)
    : { inr: 25000, usd: 300 };

  const previewKitPath = myKit ? `/kit/${myKit.slug}` : '/kit/demo';

  const handleCopySampleBioCode = async () => {
    try {
      await navigator.clipboard.writeText(previewBioCode);
      pushToast(`Copied Bio-Code ${previewBioCode}`);
    } catch {
      pushToast(previewBioCode, 'info');
    }
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Editorial Copy & CTAs */}
          <div className="lg:col-span-7 space-y-6 pt-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] assay-stamp font-mono text-[11px] font-semibold tracking-[0.06em]">
              <ShieldCheck className="w-3.5 h-3.5" />
              ASSAY OFFICE STANDARD · 0% BRAND DEAL COMMISSION
            </div>

            <h1 className="font-serif text-[44px] sm:text-[60px] lg:text-[66px] leading-[0.98] tracking-[-0.02em] text-[#111214]">
              Media kits backed by{' '}
              <span className="italic text-[#0E6B4B]">verified ownership</span>, never screenshots.
            </h1>

            <p className="font-body text-[16px] sm:text-[17px] text-[#5C5E63] leading-relaxed max-w-2xl">
              Kredo pairs live API telemetry with one-time <span className="font-mono text-[#111214]">KR-</span>{' '}
              Bio-Code verification so creators prove real channel ownership and brands inspect
              tamper-proof numbers in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(user ? '/dashboard' : '/signup')}
                className="min-h-[48px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {user ? 'Open Creator Studio' : 'Create Free Kit'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="min-h-[48px] px-5 rounded-[12px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#0E6B4B]" />
                Browse Talent
              </button>

              <button
                type="button"
                onClick={() => navigate('/kit/demo')}
                className="min-h-[48px] px-4 rounded-[12px] text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA] font-body text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                View Sample Kit
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Trust ledger strip */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
              <div className="assay-ledger p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Telemetry Policy
                </p>
                <p className="mt-1 font-body text-[13px] font-semibold text-[#111214] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0E6B4B]" />
                  Read-only API stats
                </p>
              </div>
              <div className="assay-ledger p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Dual Currency
                </p>
                <p className="mt-1 font-body text-[13px] font-semibold text-[#111214]">
                  INR ₹ &amp; USD $ Ready
                </p>
              </div>
              <div className="assay-ledger p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Export Suite
                </p>
                <p className="mt-1 font-body text-[13px] font-semibold text-[#111214]">
                  1-Page PDF + QR + Story
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Live Assay Kit Preview Card */}
          <div className="lg:col-span-5">
            <div className="assay-card p-6 space-y-5 shadow-sm">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E6E2D8]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] assay-stamp font-mono text-[10px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0E6B4B]" />
                      {myKit ? 'YOUR LIVE KIT' : 'SAMPLE ASSAY REPORT'}
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-[30px] leading-tight text-[#111214] truncate">
                    {previewName}
                  </h2>
                  <p className="font-mono text-[12px] text-[#5C5E63] truncate">
                    {previewHandle} · {previewLocation}
                  </p>
                </div>
                <KredoHallmark size={62} verified />
              </div>

              {/* Hairline Metric Ledger */}
              <div className="grid grid-cols-3 divide-x divide-[#E6E2D8] assay-ledger overflow-hidden">
                <div className="p-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                    Reach
                  </p>
                  <p className="mt-1 font-mono text-[18px] font-bold text-[#111214] tabular-nums">
                    {previewReach}
                  </p>
                </div>
                <div className="p-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                    Bio-Code
                  </p>
                  <p className="mt-1 font-mono text-[13px] font-bold text-[#0E6B4B] truncate">
                    {previewBioCode}
                  </p>
                </div>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                      Rate
                    </p>
                    <div className="inline-flex rounded-[5px] bg-[#F3EFEA] p-0.5 font-mono text-[9px]">
                      <button
                        type="button"
                        onClick={() => setCurrency('INR')}
                        className={`px-1.5 py-0.5 rounded-[4px] cursor-pointer ${
                          currency === 'INR'
                            ? 'bg-[#FFFFFF] text-[#111214] font-semibold'
                            : 'text-[#686A70]'
                        }`}
                      >
                        ₹
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrency('USD')}
                        className={`px-1.5 py-0.5 rounded-[4px] cursor-pointer ${
                          currency === 'USD'
                            ? 'bg-[#FFFFFF] text-[#111214] font-semibold'
                            : 'text-[#686A70]'
                        }`}
                      >
                        $
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 font-mono text-[15px] font-bold text-[#111214] tabular-nums">
                    {formatPrice(previewStarting.inr, previewStarting.usd, currency, true)}
                  </p>
                </div>
              </div>

              {/* Channel Tabs */}
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(['youtube', 'instagram', 'discord'] as PlatformKind[]).map((plat) => {
                    const active = selectedPlatform === plat;
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setSelectedPlatform(plat)}
                        className={`min-h-[40px] px-2.5 rounded-[10px] border font-body text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer capitalize ${
                          active
                            ? 'bg-[#111214] border-[#111214] text-[#FAF8F5]'
                            : 'bg-[#FAF8F5] border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
                        }`}
                      >
                        <PlatformIcon
                          platform={plat}
                          className={`w-3.5 h-3.5 ${active ? 'text-[#FAF8F5]' : 'text-[#111214]'}`}
                        />
                        {plat === 'youtube' ? 'YouTube' : plat === 'instagram' ? 'Instagram' : 'Discord'}
                      </button>
                    );
                  })}
                </div>

                {activeSampleChannel && (
                  <div className="assay-inset p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-[#111214]">
                          {activeSampleChannel.handle}
                        </p>
                        <p className="font-mono text-[10px] text-[#686A70]">
                          {activeSampleChannel.sourceLabel}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] assay-stamp font-mono text-[10px] font-semibold">
                        <Check className="w-3 h-3" />
                        VERIFIED
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E6E2D8]">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                          {activeSampleChannel.platform === 'discord'
                            ? 'Members'
                            : activeSampleChannel.platform === 'youtube'
                            ? 'Subscribers'
                            : 'Followers'}
                        </p>
                        <p className="font-mono text-[18px] font-bold text-[#111214] tabular-nums">
                          {activeSampleChannel.followers}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                          {activeSampleChannel.platform === 'instagram'
                            ? 'ER by Followers'
                            : activeSampleChannel.platform === 'discord'
                            ? 'Active Online'
                            : 'Avg Views'}
                        </p>
                        <p className="font-mono text-[18px] font-bold text-[#0E6B4B] tabular-nums">
                          {activeSampleChannel.platform === 'instagram'
                            ? activeSampleChannel.engagement || '4.6%'
                            : activeSampleChannel.avgViews || activeSampleChannel.reach}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigate(previewKitPath)}
                className="w-full min-h-[44px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {myKit ? 'Open Your Live Kit' : 'Inspect Full Sample Kit'}
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Bio-Code Verification Ledger */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="assay-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Anti-Spoof Ownership Protocol
              </p>
              <h2 className="mt-1 font-serif text-[32px] sm:text-[38px] leading-tight text-[#111214]">
                Verify any channel in 30 seconds without sharing passwords
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] assay-inset">
              <span className="font-mono text-[11px] text-[#686A70]">Sample Code:</span>
              <span className="font-mono text-[12px] font-bold text-[#0E6B4B]">{previewBioCode}</span>
              <button
                type="button"
                onClick={handleCopySampleBioCode}
                aria-label="Copy sample bio code"
                className="p-1.5 rounded-[6px] hover:bg-[#FFFFFF] text-[#5C5E63] hover:text-[#111214] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6E2D8] assay-ledger overflow-hidden">
            <div className="p-5 space-y-2">
              <span className="font-mono text-[11px] font-bold text-[#0E6B4B]">01 · CLAIM TOKEN</span>
              <h3 className="font-serif text-[24px] text-[#111214]">Copy your KR- Bio-Code</h3>
              <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                Every Kredo creator receives a deterministic 8-character <span className="font-mono">KR-</span>{' '}
                token bound to their account UID.
              </p>
            </div>
            <div className="p-5 space-y-2">
              <span className="font-mono text-[11px] font-bold text-[#0E6B4B]">02 · PASTE TEMPORARILY</span>
              <h3 className="font-serif text-[24px] text-[#111214]">Add to your channel bio</h3>
              <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                Drop the token into your YouTube channel description, Instagram bio, or Discord server
                description. Remove it anytime after locking.
              </p>
            </div>
            <div className="p-5 space-y-2">
              <span className="font-mono text-[11px] font-bold text-[#0E6B4B]">03 · SYNC &amp; LOCK</span>
              <h3 className="font-serif text-[24px] text-[#111214]">Live API telemetry unlocks</h3>
              <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                Kredo fetches subscribers, recent average views, and engagement rates directly from
                platform APIs—strictly read-only so numbers stay trustworthy.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
