import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  ImagePlus,
  Lock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { AuthGateCard } from '../components/AuthGateCard';
import { KitOnboardingCard } from '../components/KitOnboardingCard';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import {
  AudienceAgeGroup,
  AudienceLocation,
  CaseStudy,
  RatePackage,
} from '../types/kredo';
import {
  loadSectionVisibility,
  saveSectionVisibility,
  SectionVisibility,
} from '../utils/kredoUiState';
import { compressAndUploadMediaImage } from '../utils/mediaUpload';
import {
  buildAvatarStoragePath,
  buildPortfolioCoverStoragePath,
  MAX_AVATAR_DIMENSION,
  MAX_CASE_STUDY_HEIGHT,
  MAX_CASE_STUDY_WIDTH,
} from '../utils/mediaUploadHelpers';

type EditorTab = 'profile' | 'rates' | 'cases' | 'demographics' | 'visibility';

export function MediaKitEditorPage() {
  const { user, loading: authLoading } = useAuth();
  const { myKit, myKitLoading, saveProfileDetails, saveRatePackages } = useKitfolio();
  const { navigate, pushToast } = useUi();

  const [tab, setTab] = useState<EditorTab>('profile');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCaseId, setUploadingCaseId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [location, setLocation] = useState('');
  const [nichesText, setNichesText] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [responseTime, setResponseTime] = useState('< 4 hrs');
  const [packages, setPackages] = useState<RatePackage[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [audienceLocations, setAudienceLocations] = useState<AudienceLocation[]>([]);
  const [audienceAges, setAudienceAges] = useState<AudienceAgeGroup[]>([]);
  const [visibility, setVisibility] = useState<SectionVisibility>({
    platformProof: true,
    rateCard: true,
    audience: true,
    caseStudies: true,
  });

  useEffect(() => {
    if (!myKit) return;
    setName(myKit.name);
    setHandle(myKit.handle);
    setLocation(myKit.location);
    setNichesText(myKit.niches.join(', '));
    setBio(myKit.bio);
    setAvatarUrl(myKit.avatarUrl);
    setResponseTime(myKit.responseTime || '< 4 hrs');
    setPackages(myKit.packages);
    setCaseStudies(myKit.caseStudies);
    setAudienceLocations(myKit.audienceLocations);
    setAudienceAges(myKit.audienceAges);
    setVisibility(loadSectionVisibility(myKit.id));
  }, [myKit]);

  if (authLoading || (user && myKitLoading)) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 assay-card animate-pulse bg-[#F3EFEA]" />
      </div>
    );
  }

  if (!user) return <AuthGateCard />;
  if (!myKit) return <KitOnboardingCard />;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const result = await compressAndUploadMediaImage({
        file,
        storagePath: buildAvatarStoragePath(user.uid),
        maxWidth: MAX_AVATAR_DIMENSION,
        maxHeight: MAX_AVATAR_DIMENSION,
      });
      setAvatarUrl(result.url);
      pushToast(
        result.usedFallback
          ? 'Portrait compressed and staged. Save Profile to publish.'
          : 'Portrait uploaded to Firebase Storage. Save Profile to publish.'
      );
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to process portrait.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCaseImageUpload = async (
    caseId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingCaseId(caseId);
    try {
      const result = await compressAndUploadMediaImage({
        file,
        storagePath: buildPortfolioCoverStoragePath(user.uid, caseId),
        maxWidth: MAX_CASE_STUDY_WIDTH,
        maxHeight: MAX_CASE_STUDY_HEIGHT,
      });
      setCaseStudies((prev) =>
        prev.map((cs) => (cs.id === caseId ? { ...cs, imageUrl: result.url } : cs))
      );
      pushToast('Case study cover ready. Save changes to publish.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to process cover image.', 'error');
    } finally {
      setUploadingCaseId(null);
    }
  };

  const handleSaveAllProfile = async () => {
    setSaving(true);
    try {
      await saveProfileDetails({
        name: name.trim() || myKit.name,
        handle: handle.trim() || myKit.handle,
        location: location.trim(),
        niches: nichesText
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean)
          .slice(0, 6),
        bio: bio.trim(),
        avatarUrl,
        responseTime: responseTime.trim() || '< 4 hrs',
        audienceLocations,
        audienceAges,
        caseStudies,
      });
      saveSectionVisibility(myKit.id, visibility);
      pushToast('Media kit profile, case studies, and demographics saved.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save media kit.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePackages = async () => {
    setSaving(true);
    try {
      await saveRatePackages(packages);
      pushToast('Collaboration rate card saved.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save rate card.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = (key: keyof SectionVisibility) => {
    const next = { ...visibility, [key]: !visibility[key] };
    setVisibility(next);
    saveSectionVisibility(myKit.id, next);
    pushToast('Section visibility updated.');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Studio Nav */}
      <nav aria-label="Creator Studio sections" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => navigate('/integrations')}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
          >
            Connect &amp; Bio-Code
          </button>
          <button
            type="button"
            onClick={() => navigate('/media-kit/edit')}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
          >
            Profile &amp; Rates
          </button>
          <button
            type="button"
            onClick={() => navigate('/inquiries')}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
          >
            Inquiries
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/kit/${myKit.slug}`)}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Preview Live Kit
        </button>
      </nav>

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E6E2D8] pb-4">
        {(
          [
            { id: 'profile', label: 'Profile & Photo' },
            { id: 'rates', label: 'Rates & Packages' },
            { id: 'cases', label: 'Case Studies' },
            { id: 'demographics', label: 'Demographics' },
            { id: 'visibility', label: 'Section Visibility' },
          ] as { id: EditorTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] px-4 rounded-[10px] font-body text-[13px] font-semibold transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#111214] text-[#FAF8F5]'
                : 'bg-[#FFFFFF] border border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Profile & Photo Tab */}
      {tab === 'profile' && (
        <div className="assay-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#E6E2D8]">
            <ResilientImage
              src={avatarUrl}
              alt={name || 'Creator avatar'}
              className="w-20 h-20 rounded-[14px] object-cover border border-[#E6E2D8]"
              fallbackInitials={(name || 'KR').slice(0, 2).toUpperCase()}
            />
            <div className="space-y-2">
              <p className="font-body text-[14px] font-semibold text-[#111214]">
                Editorial Portrait (Max 400×400px, &lt; 85 KB)
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <Camera className="w-4 h-4" />
                  {uploadingAvatar ? 'Compressing...' : 'Upload JPEG / PNG / WebP'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                    className="sr-only"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="min-h-[40px] px-3 rounded-[10px] border border-[#D4CEC2] text-[#5C5E63] hover:text-[#B42318] font-body text-[12px] cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Display Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Public @Handle
              </span>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 assay-input font-mono text-[13px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Location
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mumbai, India"
                className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Typical Response Time
              </span>
              <input
                type="text"
                value={responseTime}
                onChange={(e) => setResponseTime(e.target.value)}
                placeholder="< 4 hrs"
                className="w-full min-h-[44px] px-3.5 assay-input font-mono text-[13px]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
              Categories / Niches (Comma Separated)
            </span>
            <input
              type="text"
              value={nichesText}
              onChange={(e) => setNichesText(e.target.value)}
              className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
              Creator Bio
            </span>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 assay-input font-body text-[14px]"
            />
          </label>

          {/* Locked API-Synced Read-Only Telemetry */}
          <div className="assay-inset p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70] inline-flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-[#0E6B4B]" />
                Locked API-Synced Telemetry (Edited only via channel verification)
              </p>
              <button
                type="button"
                onClick={() => navigate('/integrations')}
                className="font-mono text-[11px] font-semibold text-[#0E6B4B] hover:underline cursor-pointer"
              >
                Manage Channels →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 select-none">
              <div className="bg-[#FFFFFF] border border-[#E6E2D8] rounded-[10px] px-4 py-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                  Total Reach (Read-Only)
                </p>
                <p className="font-mono text-[20px] font-bold text-[#111214] mt-0.5">
                  {myKit.totalReach || '0'}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E6E2D8] rounded-[10px] px-4 py-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                  Avg Engagement (Read-Only)
                </p>
                <p className="font-mono text-[20px] font-bold text-[#0E6B4B] mt-0.5">
                  {myKit.avgEngagement || '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAllProfile}
              className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
      )}

      {/* Rates & Packages Tab */}
      {tab === 'rates' && (
        <div className="assay-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[28px] text-[#111214]">Sponsorship Rate Card</h2>
              <p className="font-body text-[13px] text-[#5C5E63]">
                Set exact deliverables and transparent INR + USD rates.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPackages((prev) => [
                  ...prev.slice(0, 9),
                  {
                    id: `pkg-${Date.now()}`,
                    title: 'New Brand Package',
                    description: 'Deliverables, usage rights & timeline',
                    priceInr: 25000,
                    priceUsd: 300,
                  },
                ])
              }
              className="min-h-[42px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Package
            </button>
          </div>

          <div className="space-y-4">
            {packages.map((pkg, idx) => (
              <div key={pkg.id} className="assay-inset p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Package 0{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPackages((prev) => prev.filter((p) => p.id !== pkg.id))}
                    aria-label="Delete package"
                    className="p-2 rounded-[8px] text-[#5C5E63] hover:text-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={pkg.title}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) => (p.id === pkg.id ? { ...p, title: e.target.value } : p))
                      )
                    }
                    placeholder="Package Title"
                    className="md:col-span-2 min-h-[42px] px-3.5 assay-input bg-[#FFFFFF] font-body text-[14px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={pkg.priceInr}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, priceInr: Number(e.target.value) || 0 } : p
                        )
                      )
                    }
                    placeholder="INR ₹"
                    className="min-h-[42px] px-3.5 assay-input bg-[#FFFFFF] font-mono text-[13px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={pkg.priceUsd}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((p) =>
                          p.id === pkg.id ? { ...p, priceUsd: Number(e.target.value) || 0 } : p
                        )
                      )
                    }
                    placeholder="USD $"
                    className="min-h-[42px] px-3.5 assay-input bg-[#FFFFFF] font-mono text-[13px]"
                  />
                </div>

                <input
                  type="text"
                  value={pkg.description}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((p) =>
                        p.id === pkg.id ? { ...p, description: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Deliverables, usage rights, exclusivity"
                  className="w-full min-h-[42px] px-3.5 assay-input bg-[#FFFFFF] font-body text-[13px]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSavePackages}
              className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Rate Card'}
            </button>
          </div>
        </div>
      )}

      {/* Case Studies Tab */}
      {tab === 'cases' && (
        <div className="assay-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[28px] text-[#111214]">Featured Brand Case Studies</h2>
              <p className="font-body text-[13px] text-[#5C5E63]">
                Upload campaign thumbnails (max 640×360px) and document outcomes.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCaseStudies((prev) => [
                  ...prev.slice(0, 7),
                  {
                    id: `cs-${Date.now()}`,
                    brand: 'Brand Name',
                    title: 'Campaign Title',
                    views: '100K Views',
                    ctr: '4.5% CTR',
                    imageUrl: '',
                    imageAlt: 'Campaign cover',
                    deliverables: 'YouTube Integration + Reel',
                    summary: '',
                    campaignDate: '2026',
                  },
                ])
              }
              className="min-h-[42px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Case Study
            </button>
          </div>

          <div className="space-y-5">
            {caseStudies.map((cs) => (
              <div key={cs.id} className="assay-inset p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {cs.imageUrl ? (
                      <img
                        src={cs.imageUrl}
                        alt={cs.title}
                        className="w-24 h-14 rounded-[8px] object-cover border border-[#E6E2D8]"
                      />
                    ) : (
                      <div className="w-24 h-14 rounded-[8px] bg-[#FFFFFF] border border-[#E6E2D8] flex items-center justify-center text-[#686A70]">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <label className="min-h-[38px] px-3 rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] font-body text-[12px] font-semibold text-[#111214] inline-flex items-center gap-1.5 cursor-pointer">
                      {uploadingCaseId === cs.id ? 'Uploading...' : 'Upload Cover'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleCaseImageUpload(cs.id, e)}
                        disabled={uploadingCaseId === cs.id}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCaseStudies((prev) => prev.filter((item) => item.id !== cs.id))}
                    aria-label="Remove case study"
                    className="p-2 rounded-[8px] text-[#5C5E63] hover:text-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={cs.brand}
                    onChange={(e) =>
                      setCaseStudies((prev) =>
                        prev.map((x) => (x.id === cs.id ? { ...x, brand: e.target.value } : x))
                      )
                    }
                    placeholder="Brand Name"
                    className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-body text-[13px]"
                  />
                  <input
                    type="text"
                    value={cs.title}
                    onChange={(e) =>
                      setCaseStudies((prev) =>
                        prev.map((x) => (x.id === cs.id ? { ...x, title: e.target.value } : x))
                      )
                    }
                    placeholder="Campaign Title"
                    className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-body text-[13px]"
                  />
                  <input
                    type="text"
                    value={cs.views}
                    onChange={(e) =>
                      setCaseStudies((prev) =>
                        prev.map((x) => (x.id === cs.id ? { ...x, views: e.target.value } : x))
                      )
                    }
                    placeholder="Reach / Views"
                    className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-mono text-[12px]"
                  />
                  <input
                    type="text"
                    value={cs.ctr}
                    onChange={(e) =>
                      setCaseStudies((prev) =>
                        prev.map((x) => (x.id === cs.id ? { ...x, ctr: e.target.value } : x))
                      )
                    }
                    placeholder="Outcome / CTR"
                    className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-mono text-[12px]"
                  />
                </div>

                <textarea
                  rows={2}
                  value={cs.summary}
                  onChange={(e) =>
                    setCaseStudies((prev) =>
                      prev.map((x) => (x.id === cs.id ? { ...x, summary: e.target.value } : x))
                    )
                  }
                  placeholder="Creator commentary on deliverables and conversion impact..."
                  className="w-full p-3 assay-input bg-[#FFFFFF] font-body text-[13px]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAllProfile}
              className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Case Studies'}
            </button>
          </div>
        </div>
      )}

      {/* Demographics Tab */}
      {tab === 'demographics' && (
        <div className="assay-card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-serif text-[28px] text-[#111214]">Audience Demographics</h2>
            <p className="font-body text-[13px] text-[#5C5E63]">
              Document your top audience countries and age brackets for brand media buyers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="assay-inset p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Top Locations
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setAudienceLocations((prev) => [
                      ...prev.slice(0, 7),
                      { country: 'India', percentage: 50, highlight: prev.length === 0 },
                    ])
                  }
                  className="font-mono text-[11px] font-semibold text-[#0E6B4B] cursor-pointer"
                >
                  + Add Country
                </button>
              </div>
              {audienceLocations.map((loc, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={loc.country}
                    onChange={(e) =>
                      setAudienceLocations((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, country: e.target.value } : l))
                      )
                    }
                    className="flex-1 min-h-[40px] px-3 assay-input bg-[#FFFFFF] font-body text-[13px]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={loc.percentage}
                    onChange={(e) =>
                      setAudienceLocations((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, percentage: Number(e.target.value) || 0 } : l
                        )
                      )
                    }
                    className="w-20 min-h-[40px] px-3 assay-input bg-[#FFFFFF] font-mono text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAudienceLocations((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-[#5C5E63] hover:text-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="assay-inset p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Age Brackets
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setAudienceAges((prev) => [
                      ...prev.slice(0, 5),
                      { range: '18–24', percentage: 45, highlight: prev.length === 0 },
                    ])
                  }
                  className="font-mono text-[11px] font-semibold text-[#0E6B4B] cursor-pointer"
                >
                  + Add Range
                </button>
              </div>
              {audienceAges.map((age, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={age.range}
                    onChange={(e) =>
                      setAudienceAges((prev) =>
                        prev.map((a, i) => (i === idx ? { ...a, range: e.target.value } : a))
                      )
                    }
                    className="flex-1 min-h-[40px] px-3 assay-input bg-[#FFFFFF] font-mono text-[13px]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={age.percentage}
                    onChange={(e) =>
                      setAudienceAges((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, percentage: Number(e.target.value) || 0 } : a
                        )
                      )
                    }
                    className="w-20 min-h-[40px] px-3 assay-input bg-[#FFFFFF] font-mono text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() => setAudienceAges((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-[#5C5E63] hover:text-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAllProfile}
              className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Demographics'}
            </button>
          </div>
        </div>
      )}

      {/* Section Visibility Tab */}
      {tab === 'visibility' && (
        <div className="assay-card p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-[28px] text-[#111214]">Public Section Visibility</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { key: 'platformProof', label: 'Verified Channel Proof' },
                { key: 'audience', label: 'Audience Deep-Dive' },
                { key: 'caseStudies', label: 'Featured Case Studies' },
                { key: 'rateCard', label: 'Collaboration Rate Card' },
              ] as { key: keyof SectionVisibility; label: string }[]
            ).map((item) => {
              const active = visibility[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleToggleVisibility(item.key)}
                  className="assay-inset p-4 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="font-body text-[14px] font-semibold text-[#111214]">
                    {item.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] font-mono text-[10px] font-semibold ${
                      active ? 'assay-stamp' : 'bg-[#FFFFFF] border border-[#D4CEC2] text-[#686A70]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {active ? 'VISIBLE' : 'HIDDEN'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
