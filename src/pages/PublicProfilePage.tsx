import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  QrCode,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { EngagementMethodologyTooltip } from '../components/EngagementMethodologyTooltip';
import { KredoHallmark, KredoLogo } from '../components/KredoLogo';
import {
  AnimatedBar,
  AnimatedDonut,
  AnimatedGrowthChart,
  GrowthPoint,
  OdometerNumber,
  RevealSection,
} from '../components/kit/MotionPrimitives';
import { PlatformIcon } from '../components/KredoBrand';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { mapDocToCreatorProfile, useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { DEMO_CREATOR_DOC, DEMO_CREATOR_RAW_DOC } from '../data/demoCreatorKit';
import { removeUndefinedRecursively } from '../lib/cleanPayload';
import { db } from '../lib/firebase';
import { CreatorProfile } from '../types/kredo';
import { CONSENT_CHECKBOX_LABEL, trackConsentedUsageMetric } from '../utils/cookieConsent';
import { downloadCreatorKitPdf, getPublicKitUrl } from '../utils/exportHelpers';
import { formatPrice, getStartingPackagePrice } from '../utils/kitExportLogic';
import { loadSectionVisibility } from '../utils/kredoUiState';

interface PublicProfilePageProps {
  username?: string;
  demoMode?: boolean;
}

const CHAPTERS = [
  { id: 'overview', label: 'Overview' },
  { id: 'channels', label: 'Channels' },
  { id: 'audience', label: 'Audience' },
  { id: 'collaborations', label: 'Collabs' },
  { id: 'rates', label: 'Rates' },
  { id: 'work-with-me', label: 'Work with me' },
];

export function PublicProfilePage({ username = 'demo', demoMode = false }: PublicProfilePageProps) {
  const { user } = useAuth();
  const { publicKits, myKit } = useKitfolio();
  const {
    currency,
    setCurrency,
    navigate,
    pushToast,
    isCreatorSaved,
    saveCreator,
    removeSavedCreator,
    openQrModal,
    openStoryFlex,
  } = useUi();

  const cleanSlug = (username || 'demo').trim().replace(/^@+/, '').toLowerCase();
  const isDemoMode = Boolean(demoMode || cleanSlug === 'demo');

  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [rawDoc, setRawDoc] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState('overview');
  const [exportingPdf, setExportingPdf] = useState(false);

  // Embedded Inquiry Form state
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [brandName, setBrandName] = useState('');
  const [brandEmail, setBrandEmail] = useState('');
  const [timeline, setTimeline] = useState('Within 2–4 weeks');
  const [message, setMessage] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setNotFound(false);

      if (isDemoMode) {
        const mapped = mapDocToCreatorProfile(DEMO_CREATOR_DOC.uid, DEMO_CREATOR_RAW_DOC);
        if (active) {
          setProfile(mapped);
          setRawDoc(DEMO_CREATOR_RAW_DOC);
          setSelectedPkgId(mapped.packages[0]?.id || 'custom');
          setLoading(false);
        }
        return;
      }

      try {
        const q = query(
          collection(db, 'creator_public'),
          where('username', '==', cleanSlug),
          where('published', '==', true),
          limit(1)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          const data = docSnap.data() as Record<string, unknown>;
          const mapped = mapDocToCreatorProfile(docSnap.id, data);
          if (active) {
            setProfile(mapped);
            setRawDoc(data);
            setSelectedPkgId(mapped.packages[0]?.id || 'custom');
            setLoading(false);
          }
          return;
        }

        // Owner draft preview fallback
        if (user?.uid) {
          const ownerSnap = await getDoc(doc(db, 'creator_public', user.uid));
          if (ownerSnap.exists()) {
            const ownerData = ownerSnap.data() as Record<string, unknown>;
            const ownerMapped = mapDocToCreatorProfile(ownerSnap.id, ownerData);
            if (ownerMapped.slug === cleanSlug) {
              if (active) {
                setProfile(ownerMapped);
                setRawDoc(ownerData);
                setSelectedPkgId(ownerMapped.packages[0]?.id || 'custom');
                setLoading(false);
              }
              return;
            }
          }
        }

        // Context match fallback
        if (myKit && myKit.slug === cleanSlug) {
          if (active) {
            setProfile(myKit);
            setRawDoc(null);
            setSelectedPkgId(myKit.packages[0]?.id || 'custom');
            setLoading(false);
          }
          return;
        }

        const dirMatch = publicKits.find((k) => k.slug === cleanSlug);
        if (dirMatch) {
          if (active) {
            setProfile(dirMatch);
            setRawDoc(null);
            setSelectedPkgId(dirMatch.packages[0]?.id || 'custom');
            setLoading(false);
          }
          return;
        }

        if (active) {
          setProfile(null);
          setNotFound(true);
          setLoading(false);
        }
      } catch {
        if (myKit && myKit.slug === cleanSlug) {
          if (active) {
            setProfile(myKit);
            setLoading(false);
          }
          return;
        }
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [cleanSlug, isDemoMode, user?.uid, myKit, publicKits]);

  useEffect(() => {
    const onScroll = () => {
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)));

      for (const ch of [...CHAPTERS].reverse()) {
        const el = document.getElementById(ch.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            setActiveChapter(ch.id);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibility = useMemo(
    () => (profile ? loadSectionVisibility(profile.id) : { platformProof: true, rateCard: true, audience: true, caseStudies: true }),
    [profile]
  );

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-56 assay-card animate-pulse bg-[#F3EFEA]" />
        <div className="h-36 assay-card animate-pulse bg-[#F3EFEA]" />
        <div className="h-72 assay-card animate-pulse bg-[#F3EFEA]" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20">
        <div className="assay-card p-8 text-center space-y-4">
          <KredoHallmark size={56} verified={false} />
          <h1 className="font-serif text-[36px] text-[#111214]">Media Kit Not Found</h1>
          <p className="font-body text-[14px] text-[#5C5E63]">
            This creator kit is unpublished or does not exist. Browse verified talent or inspect
            our sample kit.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/discover')}
              className="min-h-[44px] px-5 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
            >
              Discover Creators
            </button>
            <button
              type="button"
              onClick={() => navigate('/kit/demo')}
              className="min-h-[44px] px-5 rounded-[10px] border border-[#D4CEC2] bg-[#FFFFFF] text-[#111214] font-body text-[13px] font-semibold cursor-pointer"
            >
              View Sample Kit
            </button>
          </div>
        </div>
      </div>
    );
  }

  const verifiedChannels = profile.channels.filter((c) => c.verified);
  const activeChannels = profile.channels.filter((c) => c.verified || Boolean(c.handle.trim()));
  const starting = getStartingPackagePrice(profile);
  const saved = isCreatorSaved(profile.ownerUid || profile.id);

  const audienceTrend = Array.isArray(rawDoc?.audienceTrend)
    ? (rawDoc.audienceTrend as GrowthPoint[])
    : [];

  const topContent = Array.isArray(rawDoc?.topContent)
    ? (rawDoc.topContent as {
        id: string;
        platform: string;
        format: string;
        title: string;
        views: string;
        engagement: string;
      }[])
    : [];

  const genderSegments = Array.isArray((rawDoc?.publicAudience as Record<string, unknown> | undefined)?.genderDistribution)
    ? ((rawDoc?.publicAudience as { genderDistribution: { label: string; percentage: number }[] }).genderDistribution)
    : [];

  const selectedPackage = profile.packages.find((p) => p.id === selectedPkgId);

  const handleCopyKitUrl = async () => {
    const url = isDemoMode ? `${window.location.origin}/kit/demo` : getPublicKitUrl(profile.slug);
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Public kit URL copied.');
    } catch {
      pushToast(url, 'info');
    }
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadCreatorKitPdf(profile, currency);
      pushToast('Editorial Media Kit PDF downloaded.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to export PDF.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleEmbeddedInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError('');

    if (!brandName.trim() || !brandEmail.trim() || !message.trim()) {
      setInquiryError('Please complete brand name, work email, and campaign brief.');
      return;
    }
    if (!consentChecked) {
      setInquiryError('Please confirm the Privacy Policy & Terms consent checkbox.');
      return;
    }

    if (isDemoMode) {
      setInquirySuccess(true);
      pushToast(
        'Demo Mode — In a live kit, this pitch goes straight to the creator’s Inquiries inbox.',
        'info'
      );
      return;
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const budgetInr = selectedPackage?.priceInr ?? starting.inr;
      const budgetUsd = selectedPackage?.priceUsd ?? starting.usd;
      const pkgTitle = selectedPackage?.title || 'Custom Collaboration Brief';

      const payload = removeUndefinedRecursively({
        creatorId: profile.ownerUid || profile.id,
        creatorUid: profile.ownerUid || profile.id,
        creatorUsername: profile.slug,
        brandName: brandName.trim().slice(0, 100),
        brandEmail: brandEmail.trim().slice(0, 256),
        brandUid: user?.uid,
        campaignType: pkgTitle.slice(0, 100),
        packageTitle: pkgTitle.slice(0, 200),
        deliverables: (selectedPackage?.description || pkgTitle).slice(0, 500),
        budgetRange: formatPrice(budgetInr, budgetUsd, currency),
        budget: `${Math.round(budgetInr)}|${Math.round(budgetUsd)}`,
        timeline: timeline.trim() || 'Flexible',
        message: message.trim().slice(0, 3000),
        status: 'new',
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await addDoc(collection(db, 'inquiries'), payload);
      trackConsentedUsageMetric('public_kit_inquiry_submitted');
      setInquirySuccess(true);
      pushToast(`Campaign brief sent to ${profile.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit brief.';
      setInquiryError(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-24 sm:pb-16">
      {/* Demo Mode Banner */}
      {isDemoMode && (
        <div className="no-print bg-[#EEF5F1] border-b border-[#0E6B4B]/20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#0E6B4B] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#0E6B4B]" />
              DEMO PREVIEW · Sample Creator Assay Kit
            </div>
            <button
              type="button"
              onClick={() => navigate(user ? '/dashboard' : '/signup')}
              className="inline-flex items-center gap-1 font-body text-[12px] font-semibold text-[#111214] hover:underline cursor-pointer"
            >
              Create Your Own Kit
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Owner Unpublished Draft Banner */}
      {!isDemoMode && !profile.publishPublicKit && user?.uid === profile.ownerUid && (
        <div className="no-print bg-[#FEF6EC] border-b border-[#F2D3A4]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-[#8A5300] font-semibold">
              OWNER PREVIEW · Your kit is currently in Draft mode
            </span>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="font-body text-[12px] font-semibold text-[#111214] underline cursor-pointer"
            >
              Publish in Studio →
            </button>
          </div>
        </div>
      )}

      {/* Sticky Editorial Chapter Bar */}
      <div className="no-print sticky top-16 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6E2D8]">
        <div className="h-[2px] bg-[#EFECE5] w-full">
          <div
            className="h-full bg-[#0E6B4B] transition-[width] duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => scrollToSection(ch.id)}
                className={`px-3 py-1.5 rounded-[7px] font-mono text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                  activeChapter === ch.id
                    ? 'bg-[#111214] text-[#FAF8F5]'
                    : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-[7px] bg-[#FFFFFF] border border-[#E6E2D8] p-0.5 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={`px-2 py-1 rounded-[5px] cursor-pointer ${
                  currency === 'INR' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
                }`}
              >
                INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-2 py-1 rounded-[5px] cursor-pointer ${
                  currency === 'USD' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
                }`}
              >
                USD
              </button>
            </div>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleDownloadPdf}
              className="min-h-[34px] px-3 rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('work-with-me')}
              className="min-h-[34px] px-3.5 rounded-[8px] bg-[#111214] text-[#FAF8F5] font-body text-[12px] font-semibold cursor-pointer"
            >
              Work with me
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-10">
        {/* Overview Hero Assay Card */}
        <RevealSection immediate id="overview" className="assay-card p-6 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-6 min-w-0">
              <ResilientImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-[16px] object-cover border border-[#E6E2D8] shrink-0"
                fallbackInitials={profile.name.slice(0, 2).toUpperCase()}
              />
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[6px] font-mono text-[10px] font-semibold ${
                      verifiedChannels.length > 0
                        ? 'assay-stamp'
                        : 'bg-[#F3EFEA] border border-[#E6E2D8] text-[#5C5E63]'
                    }`}
                  >
                    {verifiedChannels.length > 0 ? 'ASSAY VERIFIED REPORT' : 'KREDO MEDIA KIT'}
                  </span>
                  <span className="font-mono text-[10px] text-[#686A70]">
                    {profile.bioCode} · {profile.syncedAgo}
                  </span>
                </div>

                <h1 className="font-serif text-[40px] sm:text-[52px] leading-[1.02] text-[#111214]">
                  {profile.name}
                </h1>
                <p className="font-mono text-[13px] text-[#5C5E63]">
                  {profile.handle}
                  {profile.location ? ` · ${profile.location}` : ''} · Replies{' '}
                  {profile.responseTime}
                </p>

                {profile.niches.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {profile.niches.map((niche) => (
                      <span
                        key={niche}
                        className="px-2.5 py-1 rounded-[6px] bg-[#F3EFEA] border border-[#E6E2D8] font-mono text-[10px] text-[#5C5E63]"
                      >
                        {niche}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <KredoHallmark size={74} verified={verifiedChannels.length > 0} />
              <div className="no-print flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => (saved ? removeSavedCreator(profile.ownerUid || profile.id) : saveCreator(profile))}
                  className={`min-h-[40px] px-3.5 rounded-[10px] border font-body text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    saved
                      ? 'bg-[#EEF5F1] border-[#0E6B4B]/40 text-[#0E6B4B]'
                      : 'bg-[#FFFFFF] border-[#D4CEC2] text-[#111214]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                  {saved ? 'Shortlisted' : 'Shortlist'}
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyKitUrl}
                    aria-label="Copy link"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openQrModal(profile)}
                    aria-label="QR Code"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openStoryFlex(profile)}
                    aria-label="Story Card"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] flex items-center justify-center text-[#0E6B4B] hover:border-[#0E6B4B] cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="font-body text-[16px] text-[#5C5E63] leading-relaxed max-w-3xl">
              {profile.bio}
            </p>
          )}

          {/* 4-Column Odometer Assay Ledger */}
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E6E2D8] assay-ledger overflow-hidden">
            <div className="p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Total Verified Reach
              </p>
              <p className="mt-1.5 text-[28px] font-bold text-[#111214]">
                <OdometerNumber value={profile.totalReach || '0'} immediate />
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Avg Engagement
              </p>
              <p className="mt-1.5 text-[28px] font-bold text-[#0E6B4B]">
                <OdometerNumber value={profile.avgEngagement || '—'} immediate />
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Verified Channels
              </p>
              <p className="mt-1.5 font-mono text-[28px] font-bold text-[#111214] tabular-nums">
                {verifiedChannels.length}/{profile.channels.length}
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Starting Rate ({currency})
              </p>
              <p className="mt-1.5 text-[24px] font-bold text-[#111214]">
                <OdometerNumber
                  value={formatPrice(starting.inr, starting.usd, currency, true)}
                  immediate
                />
              </p>
            </div>
          </div>
        </RevealSection>

        {/* Chapter 01 & 02: Channels & Growth */}
        {visibility.platformProof && activeChannels.length > 0 && (
          <RevealSection as="section" id="channels" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                  01 · Verified Telemetry Ledger
                </p>
                <h2 className="font-serif text-[34px] text-[#111214]">
                  Channel Ownership &amp; Live Proof
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#686A70] inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#0E6B4B]" />
                Read-only API data
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {activeChannels.map((ch) => (
                <article key={ch.id} className="assay-card p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E6E2D8]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-[9px] assay-inset flex items-center justify-center">
                        <PlatformIcon platform={ch.platform} className="w-4 h-4 text-[#111214]" />
                      </span>
                      <div>
                        <h3 className="font-serif text-[22px] leading-none text-[#111214]">
                          {ch.name}
                        </h3>
                        <p className="font-mono text-[11px] text-[#5C5E63] mt-0.5">{ch.handle}</p>
                      </div>
                    </div>
                    {ch.verified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] assay-stamp font-mono text-[9px] font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        VERIFIED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-[5px] bg-[#F3EFEA] border border-[#E6E2D8] font-mono text-[9px] text-[#686A70]">
                        LINKED
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="assay-inset p-3">
                      <p className="font-mono text-[9px] uppercase text-[#686A70]">
                        {ch.metric1Label}
                      </p>
                      <p className="font-mono text-[20px] font-bold text-[#111214] tabular-nums mt-0.5">
                        {ch.verified ? ch.metric1Value : '—'}
                      </p>
                    </div>
                    <div className="assay-inset p-3">
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-mono text-[9px] uppercase text-[#686A70]">
                          {ch.metric2Label}
                        </p>
                        {ch.platform === 'instagram' && (
                          <EngagementMethodologyTooltip
                            basis="followers"
                            postsSampled={ch.postsSampled}
                          />
                        )}
                      </div>
                      <p className="font-mono text-[20px] font-bold text-[#0E6B4B] tabular-nums mt-0.5">
                        {ch.verified ? ch.metric2Value : '—'}
                      </p>
                    </div>
                  </div>

                  {ch.platform === 'youtube' && (
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#5C5E63] pt-1">
                      <span className="inline-flex items-center gap-1">
                        ER by Views
                        <EngagementMethodologyTooltip
                          basis="views"
                          postsSampled={ch.postsSampled}
                          align="left"
                        />
                      </span>
                      <span className="font-bold text-[#0E6B4B]">
                        {ch.verified && typeof ch.engagementRate === 'number'
                          ? `${ch.engagementRate}%`
                          : '—'}
                      </span>
                    </div>
                  )}

                  {ch.channelUrl && (
                    <a
                      href={ch.channelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#111214] hover:text-[#0E6B4B]"
                    >
                      Open {ch.name}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </article>
              ))}
            </div>

            {audienceTrend.length >= 2 && (
              <div className="assay-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold">
                      02 · Audience Trajectory
                    </p>
                    <h3 className="font-serif text-[26px] text-[#111214]">
                      Verified Cross-Platform Growth
                    </h3>
                  </div>
                  <span className="font-mono text-[12px] font-bold text-[#0E6B4B]">
                    {audienceTrend[audienceTrend.length - 1]?.formattedValue || profile.totalReach}
                  </span>
                </div>
                <AnimatedGrowthChart points={audienceTrend} />
              </div>
            )}
          </RevealSection>
        )}

        {/* Chapter 03: Audience Deep-Dive */}
        {visibility.audience &&
          (profile.audienceLocations.length > 0 || profile.audienceAges.length > 0) && (
            <RevealSection as="section" id="audience" className="assay-card p-6 sm:p-8 space-y-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                  03 · Audience Deep-Dive
                </p>
                <h2 className="font-serif text-[32px] text-[#111214]">
                  Geography &amp; Age Distribution
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {profile.audienceLocations.length > 0 && (
                  <div className="space-y-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                      Top Countries
                    </p>
                    <div className="space-y-3">
                      {profile.audienceLocations.map((loc, idx) => (
                        <div key={loc.country} className="space-y-1.5">
                          <div className="flex justify-between text-[13px] font-body">
                            <span className="font-medium text-[#111214]">{loc.country}</span>
                            <span className="font-mono font-semibold text-[#111214]">
                              {loc.percentage}%
                            </span>
                          </div>
                          <AnimatedBar
                            percentage={loc.percentage}
                            active={idx === 0 || Boolean(loc.highlight)}
                            delayMs={idx * 70}
                            label={`${loc.country} share`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-6">
                  {profile.audienceAges.length > 0 && (
                    <div className="space-y-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                        Core Age Brackets
                      </p>
                      <div className="space-y-3">
                        {profile.audienceAges.map((age, idx) => (
                          <div key={age.range} className="space-y-1.5">
                            <div className="flex justify-between text-[13px] font-body">
                              <span className="font-mono text-[#111214]">{age.range}</span>
                              <span className="font-mono font-semibold text-[#111214]">
                                {age.percentage}%
                              </span>
                            </div>
                            <AnimatedBar
                              percentage={age.percentage}
                              active={idx === 0 || Boolean(age.highlight)}
                              delayMs={idx * 70}
                              label={`${age.range} age share`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {genderSegments.length > 0 && (
                    <div className="pt-4 border-t border-[#E6E2D8]">
                      <AnimatedDonut segments={genderSegments} centerLabel="SPLIT" />
                    </div>
                  )}
                </div>
              </div>
            </RevealSection>
          )}

        {/* Top Performing Content + Case Studies */}
        {visibility.caseStudies &&
          (topContent.length > 0 || profile.caseStudies.length > 0) && (
            <RevealSection as="section" id="collaborations" className="space-y-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                  04 · Proof of Performance
                </p>
                <h2 className="font-serif text-[32px] text-[#111214]">
                  Selected Brand Collaborations
                </h2>
              </div>

              {topContent.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {topContent.map((item) => (
                    <div key={item.id} className="assay-inset p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase text-[#0E6B4B] font-semibold">
                          {item.platform} · {item.format}
                        </p>
                        <p className="font-body text-[14px] font-semibold text-[#111214] truncate mt-0.5">
                          {item.title}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-[13px] font-bold text-[#111214]">
                          {item.views}
                        </p>
                        <p className="font-mono text-[11px] text-[#0E6B4B]">{item.engagement}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {profile.caseStudies.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {profile.caseStudies.map((cs) => (
                    <article key={cs.id} className="assay-card overflow-hidden flex flex-col">
                      {cs.imageUrl && (
                        <img
                          src={cs.imageUrl}
                          alt={cs.imageAlt || cs.title}
                          className="w-full h-44 object-cover border-b border-[#E6E2D8]"
                        />
                      )}
                      <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold">
                              {cs.brand}
                            </span>
                            <span className="font-mono text-[10px] text-[#686A70]">
                              {cs.campaignDate}
                            </span>
                          </div>
                          <h3 className="font-serif text-[26px] leading-tight text-[#111214]">
                            {cs.title}
                          </h3>
                          {cs.summary && (
                            <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                              {cs.summary}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-[#E6E2D8] flex items-center justify-between font-mono text-[12px]">
                          <span className="font-bold text-[#111214]">{cs.views}</span>
                          <span className="font-bold text-[#0E6B4B]">{cs.ctr}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </RevealSection>
          )}

        {/* Chapter 06: Rate Card */}
        {visibility.rateCard && profile.packages.length > 0 && (
          <RevealSection as="section" id="rates" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                  05 · Transparent Packages
                </p>
                <h2 className="font-serif text-[32px] text-[#111214]">
                  Collaboration Rate Card ({currency})
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#686A70]">
                Click any package to prefill your brief below
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {profile.packages.map((pkg) => {
                const selected = selectedPkgId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setSelectedPkgId(pkg.id);
                      scrollToSection('work-with-me');
                    }}
                    className={`assay-card p-6 text-left flex flex-col justify-between gap-4 cursor-pointer ${
                      selected ? 'border-[#0E6B4B] ring-1 ring-[#0E6B4B]' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <h3 className="font-serif text-[25px] leading-tight text-[#111214]">
                        {pkg.title}
                      </h3>
                      <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#E6E2D8] flex items-center justify-between">
                      <span className="font-mono text-[22px] font-bold text-[#111214]">
                        {formatPrice(pkg.priceInr, pkg.priceUsd, currency)}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[#0E6B4B] font-semibold">
                        Select →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </RevealSection>
        )}

        {/* Chapter 07: Embedded Work With Me Brief */}
        <RevealSection as="section" id="work-with-me" className="assay-card p-6 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
              06 · Direct Campaign Dispatch
            </p>
            <h2 className="font-serif text-[34px] text-[#111214]">
              Work with {profile.name}
            </h2>
            <p className="font-body text-[14px] text-[#5C5E63]">
              Briefs go straight to the creator’s workspace with 0% Kredo fee.
            </p>
          </div>

          {inquirySuccess ? (
            <div className="assay-inset p-6 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-[12px] font-semibold text-[#0E6B4B]">
                <CheckCircle2 className="w-4 h-4" />
                BRIEF RECEIVED
              </div>
              <p className="font-body text-[14px] text-[#111214]">
                {isDemoMode
                  ? 'Demo Mode — In a live kit, this pitch goes straight to the creator’s Inquiries inbox.'
                  : `Your campaign brief has been delivered to ${profile.name}.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setInquirySuccess(false);
                  setMessage('');
                }}
                className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[12px] font-semibold cursor-pointer"
              >
                Send Another Brief
              </button>
            </div>
          ) : (
            <form onSubmit={handleEmbeddedInquirySubmit} className="space-y-4">
              {inquiryError && (
                <div
                  role="alert"
                  className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 font-body text-[13px] text-[#B42318]"
                >
                  {inquiryError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Brand / Agency *
                  </span>
                  <input
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="e.g. Nothing India"
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Work Email *
                  </span>
                  <input
                    type="email"
                    required
                    value={brandEmail}
                    onChange={(e) => setBrandEmail(e.target.value)}
                    placeholder="team@brand.com"
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Package Selection
                  </span>
                  <select
                    value={selectedPkgId}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  >
                    {profile.packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.title} ({formatPrice(pkg.priceInr, pkg.priceUsd, currency)})
                      </option>
                    ))}
                    <option value="custom">Custom Collaboration Brief</option>
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Timeline
                  </span>
                  <input
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Campaign Brief &amp; Deliverables *
                </span>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Outline campaign goals, deliverables, usage rights, and launch date..."
                  className="w-full p-3.5 assay-input font-body text-[14px]"
                />
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0E6B4B] cursor-pointer shrink-0"
                />
                <span className="font-body text-[12px] text-[#5C5E63] leading-relaxed">
                  {CONSENT_CHECKBOX_LABEL}
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending Brief...' : 'Dispatch Campaign Brief'}
              </button>
            </form>
          )}
        </RevealSection>

        <div className="pt-4 pb-2 flex justify-center">
          <KredoLogo variant="stacked" size="sm" showTagline onClick={() => navigate('/')} />
        </div>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="no-print md:hidden fixed bottom-16 inset-x-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E6E2D8] px-4 py-2.5 flex items-center gap-3">
        <button
          type="button"
          disabled={exportingPdf}
          onClick={handleDownloadPdf}
          className="flex-1 min-h-[44px] px-3 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download PDF
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('work-with-me')}
          className="flex-1 min-h-[44px] px-3 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Work with me
        </button>
      </div>
    </div>
  );
}
