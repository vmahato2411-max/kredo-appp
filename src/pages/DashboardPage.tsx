import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Inbox,
  Link2,
  Lock,
  Pencil,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { AuthGateCard } from '../components/AuthGateCard';
import { KredoHallmark } from '../components/KredoLogo';
import { KitOnboardingCard } from '../components/KitOnboardingCard';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { calculateShareReadiness } from '../lib/readinessScore';
import { downloadCreatorKitPdf, getPublicKitUrl } from '../utils/exportHelpers';

export function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { myKit, myKitLoading, myInquiries, toggleKitSetting } = useKitfolio();
  const { currency, navigate, pushToast, openQrModal, openStoryFlex } = useUi();

  const [togglingField, setTogglingField] = useState<'publishPublicKit' | 'brandDiscovery' | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const readiness = useMemo(() => {
    if (!myKit) return null;
    const integrations = myKit.channels.map((ch) => ({
      id: ch.id,
      name: ch.name,
      platform: ch.platform,
      handle: ch.handle,
      url: ch.channelUrl,
      channelUrl: ch.channelUrl,
      apiVersion: ch.platform === 'youtube' ? 'v3' : ch.platform === 'discord' ? 'v9' : 'rapidapi',
      connected: Boolean(ch.handle),
      status: ch.handle ? ('connected' as const) : ('disconnected' as const),
      lastSynced: ch.lastSyncedAt || null,
      followers: ch.verified ? ch.metric1Value : '',
    }));
    const services = myKit.packages.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      price: `₹${p.priceInr}`,
    }));
    const portfolio = myKit.caseStudies.map((cs) => ({
      id: cs.id,
      title: cs.title,
      brandName: cs.brand,
    }));
    return calculateShareReadiness(
      {
        displayName: myKit.name,
        handle: myKit.handle,
        avatarUrl: myKit.avatarUrl,
        bio: myKit.bio,
        categories: myKit.niches,
        startingRate: myKit.packages[0] ? `₹${myKit.packages[0].priceInr}` : '',
      },
      integrations,
      services,
      portfolio,
      myKit.publishPublicKit
    );
  }, [myKit]);

  if (authLoading || (user && myKitLoading)) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-32 assay-card animate-pulse bg-[#F3EFEA]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 assay-card animate-pulse bg-[#F3EFEA]" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGateCard />;
  }

  if (!myKit || !readiness) {
    return <KitOnboardingCard />;
  }

  const verifiedCount = myKit.channels.filter((c) => c.verified).length;
  const unreadInquiries = myInquiries.filter((i) => i.status === 'new').length;
  const publicKitUrl = getPublicKitUrl(myKit.slug);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast(`${label} copied to clipboard.`);
    } catch {
      pushToast(text, 'info');
    }
  };

  const handleToggle = async (field: 'publishPublicKit' | 'brandDiscovery') => {
    setTogglingField(field);
    try {
      await toggleKitSetting(field);
      pushToast(
        field === 'publishPublicKit'
          ? !myKit.publishPublicKit
            ? 'Public media kit is now live.'
            : 'Public media kit moved to draft.'
          : !myKit.brandDiscovery
          ? 'Profile listed in Discover directory.'
          : 'Removed from Discover directory.'
      );
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update visibility.', 'error');
    } finally {
      setTogglingField(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadCreatorKitPdf(myKit, currency);
      pushToast('Editorial Media Kit PDF downloaded.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to export PDF.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const checklist = [
    { label: 'Claim display name & @handle', done: readiness.hasIdentity, action: () => navigate('/media-kit/edit') },
    { label: 'Upload profile portrait', done: readiness.hasPhoto, action: () => navigate('/media-kit/edit') },
    { label: 'Add editorial bio & niches', done: readiness.hasBioAndCategory, action: () => navigate('/media-kit/edit') },
    { label: 'Connect & verify a social channel (includes visual API key guide)', done: readiness.hasSocialStats && verifiedCount > 0, action: () => navigate('/integrations') },
    { label: 'Configure rate card packages', done: readiness.hasRatesOrPackage, action: () => navigate('/media-kit/edit') },
    { label: 'Add a brand case study', done: readiness.hasCaseStudy, action: () => navigate('/media-kit/edit') },
    { label: 'Publish live public kit', done: readiness.hasPublishedProfile, action: () => handleToggle('publishPublicKit') },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Studio Sub-navigation Strip */}
      <nav aria-label="Creator Studio sections" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => navigate('/integrations')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5 text-[#0E6B4B]" />
          Connect &amp; Bio-Code
        </button>
        <button
          type="button"
          onClick={() => navigate('/media-kit/edit')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 text-[#5C5E63]" />
          Profile &amp; Rates
        </button>
        <button
          type="button"
          onClick={() => navigate('/inquiries')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Inbox className="w-3.5 h-3.5 text-[#5C5E63]" />
          Inquiries
          {unreadInquiries > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#0E6B4B] text-[#FAF8F5] font-mono text-[10px]">
              {unreadInquiries}
            </span>
          )}
        </button>
      </nav>

      {/* Hero Identity & Assay Seal */}
      <section className="assay-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] font-mono text-[10px] uppercase tracking-[0.12em] font-semibold ${
                verifiedCount > 0
                  ? 'assay-stamp'
                  : 'bg-[#F3EFEA] border border-[#E6E2D8] text-[#5C5E63]'
              }`}
            >
              {verifiedCount > 0 ? 'ASSAY VERIFIED CREATOR' : 'VERIFICATION PENDING'}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(myKit.bioCode, 'Bio-Code')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#FAF8F5] border border-[#D4CEC2] hover:border-[#111214] font-mono text-[11px] font-semibold text-[#111214] cursor-pointer"
            >
              <span>BIO-CODE: {myKit.bioCode}</span>
              <Copy className="w-3 h-3 text-[#686A70]" />
            </button>
          </div>

          <h1 className="font-serif text-[36px] sm:text-[42px] leading-[1.05] text-[#111214] truncate">
            {myKit.name}
          </h1>
          <p className="font-mono text-[12px] text-[#5C5E63] break-all">
            {myKit.handle} · Live URL: {publicKitUrl}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <KredoHallmark size={70} verified={verifiedCount > 0} />
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => navigate(`/kit/${myKit.slug}`)}
              className="min-h-[42px] px-4 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Public Kit
            </button>
            <button
              type="button"
              onClick={() => navigate('/kit/demo')}
              className="min-h-[38px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:bg-[#F3EFEA] text-[#5C5E63] hover:text-[#111214] font-body text-[12px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              View Demo Kit
            </button>
          </div>
        </div>
      </section>

      {/* 4-Card Hairline KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2D8] assay-ledger overflow-hidden">
        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70] inline-flex items-center gap-1">
            <Lock className="w-3 h-3 text-[#0E6B4B]" />
            Total Reach
          </p>
          <p className="mt-1.5 font-mono text-[28px] font-bold text-[#111214] tabular-nums">
            {myKit.totalReach}
          </p>
          <p className="font-mono text-[10px] text-[#686A70] mt-1">{myKit.reachDelta}</p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
            Verified Channels
          </p>
          <p className="mt-1.5 font-mono text-[28px] font-bold text-[#0E6B4B] tabular-nums">
            {verifiedCount} / {myKit.channels.length}
          </p>
          <p className="font-mono text-[10px] text-[#686A70] mt-1">API + Bio-Code Locked</p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
            Active Packages
          </p>
          <p className="mt-1.5 font-mono text-[28px] font-bold text-[#111214] tabular-nums">
            {myKit.packages.length}
          </p>
          <p className="font-mono text-[10px] text-[#686A70] mt-1">Dual Currency INR/USD</p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
            Kit Readiness
          </p>
          <p className="mt-1.5 font-mono text-[28px] font-bold text-[#111214] tabular-nums">
            {readiness.score}%
          </p>
          <p className="font-mono text-[10px] text-[#686A70] mt-1">
            {readiness.isDiscoveryEligible ? 'Discovery Eligible' : 'Target ≥ 70%'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Share & Export + Visibility Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div className="assay-card p-6 space-y-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                Live Share &amp; Export Suite
              </p>
              <h2 className="font-serif text-[26px] text-[#111214]">
                Distribute your verified kit
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => handleCopy(publicKitUrl, 'Public kit URL')}
                className="min-h-[46px] px-3 rounded-[10px] bg-[#FAF8F5] border border-[#E6E2D8] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4 text-[#5C5E63]" />
                Copy Link
              </button>

              <button
                type="button"
                disabled={exportingPdf}
                onClick={handleDownloadPdf}
                className="min-h-[46px] px-3 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {exportingPdf ? 'Exporting...' : 'Download PDF'}
              </button>

              <button
                type="button"
                onClick={() => openQrModal(myKit)}
                className="min-h-[46px] px-3 rounded-[10px] bg-[#FAF8F5] border border-[#E6E2D8] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#0E6B4B]" />
                QR Code
              </button>

              <button
                type="button"
                onClick={() => openStoryFlex(myKit)}
                className="min-h-[46px] px-3 rounded-[10px] bg-[#FAF8F5] border border-[#E6E2D8] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#0E6B4B]" />
                Story Card
              </button>
            </div>
          </div>

          <div className="assay-card p-6 space-y-4">
            <h2 className="font-serif text-[26px] text-[#111214]">Publishing &amp; Discovery</h2>

            <div className="space-y-3">
              <div className="assay-inset p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Eye className="w-4 h-4 text-[#0E6B4B] mt-1 shrink-0" />
                  <div>
                    <p className="font-body text-[14px] font-semibold text-[#111214]">
                      Publish Public Media Kit
                    </p>
                    <p className="font-body text-[12px] text-[#5C5E63]">
                      Anyone with <span className="font-mono">/kit/{myKit.slug}</span> can view your
                      assay report and submit brand briefs.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={togglingField === 'publishPublicKit'}
                  onClick={() => handleToggle('publishPublicKit')}
                  className={`min-h-[40px] px-4 rounded-[10px] font-mono text-[11px] font-semibold cursor-pointer shrink-0 transition-colors ${
                    myKit.publishPublicKit
                      ? 'bg-[#0E6B4B] text-[#FAF8F5]'
                      : 'bg-[#FFFFFF] border border-[#D4CEC2] text-[#5C5E63]'
                  }`}
                >
                  {togglingField === 'publishPublicKit'
                    ? 'Saving...'
                    : myKit.publishPublicKit
                    ? 'LIVE'
                    : 'DRAFT'}
                </button>
              </div>

              <div className="assay-inset p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Globe className="w-4 h-4 text-[#0E6B4B] mt-1 shrink-0" />
                  <div>
                    <p className="font-body text-[14px] font-semibold text-[#111214]">
                      Brand Discovery Opt-In
                    </p>
                    <p className="font-body text-[12px] text-[#5C5E63]">
                      List your kit inside Kredo’s searchable Discover directory for brand teams.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={togglingField === 'brandDiscovery'}
                  onClick={() => handleToggle('brandDiscovery')}
                  className={`min-h-[40px] px-4 rounded-[10px] font-mono text-[11px] font-semibold cursor-pointer shrink-0 transition-colors ${
                    myKit.brandDiscovery
                      ? 'bg-[#0E6B4B] text-[#FAF8F5]'
                      : 'bg-[#FFFFFF] border border-[#D4CEC2] text-[#5C5E63]'
                  }`}
                >
                  {togglingField === 'brandDiscovery'
                    ? 'Saving...'
                    : myKit.brandDiscovery
                    ? 'LISTED'
                    : 'HIDDEN'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Readiness Checklist */}
        <div className="lg:col-span-5">
          <div className="assay-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70]">
                  Audit Checklist
                </p>
                <h2 className="font-serif text-[26px] text-[#111214]">Share Readiness</h2>
              </div>
              <span className="font-mono text-[20px] font-bold text-[#0E6B4B]">
                {readiness.score}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#EFECE5] overflow-hidden">
              <div
                className="h-full bg-[#0E6B4B] transition-all duration-500"
                style={{ width: `${readiness.score}%` }}
              />
            </div>

            <p className="font-body text-[12px] text-[#5C5E63]">{readiness.helperMessage}</p>

            <ul className="divide-y divide-[#E6E2D8] assay-ledger overflow-hidden">
              {checklist.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={item.action}
                    className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5 font-body text-[13px] text-[#111214]">
                      {item.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0E6B4B] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#D4CEC2] shrink-0" />
                      )}
                      <span className={item.done ? 'text-[#5C5E63]' : 'font-medium text-[#111214]'}>
                        {item.label}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#686A70]">
                      {item.done ? 'Done' : 'Fix →'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
