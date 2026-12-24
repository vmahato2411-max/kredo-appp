import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PlatformIcon } from '../components/KredoBrand';
import { KredoHallmark } from '../components/KredoLogo';
import { ResilientImage } from '../components/ResilientImage';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { exportCreatorsCsv } from '../utils/exportHelpers';
import { formatPrice, getStartingPackagePrice } from '../utils/kitExportLogic';

export function DiscoverPage({ savedOnly = false }: { savedOnly?: boolean }) {
  const { publicKits, publicKitsLoading } = useKitfolio();
  const {
    currency,
    setCurrency,
    savedCreatorIds,
    isCreatorSaved,
    saveCreator,
    removeSavedCreator,
    openPitch,
    navigate,
    pushToast,
  } = useUi();

  const [queryText, setQueryText] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'youtube' | 'instagram' | 'discord'>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const filteredCreators = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return publicKits.filter((creator) => {
      if (savedOnly && !savedCreatorIds.includes(creator.ownerUid || creator.id)) {
        return false;
      }
      if (verifiedOnly && !creator.channels.some((c) => c.verified)) {
        return false;
      }
      if (platformFilter !== 'all') {
        const hasPlat = creator.channels.some(
          (c) => c.platform === platformFilter && (Boolean(c.handle.trim()) || c.verified)
        );
        if (!hasPlat) return false;
      }
      if (q) {
        const haystack = [
          creator.name,
          creator.handle,
          creator.location,
          creator.bio,
          ...creator.niches,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [publicKits, savedOnly, savedCreatorIds, verifiedOnly, platformFilter, queryText]);

  const handleExportCsv = () => {
    if (filteredCreators.length === 0) {
      pushToast('No creators in the current view to export.', 'info');
      return;
    }
    exportCreatorsCsv(filteredCreators, currency);
    pushToast('Exported talent ledger CSV.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] assay-stamp font-mono text-[10px] uppercase tracking-[0.14em] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Talent Directory
          </span>
          <h1 className="font-serif text-[38px] sm:text-[46px] leading-[1.04] text-[#111214]">
            {savedOnly ? 'Saved Creator Shortlist' : 'Discover Assay-Verified Creators'}
          </h1>
          <p className="font-body text-[15px] text-[#5C5E63]">
            Filter creators by verified channel telemetry, transparent INR/USD packages, and niche.
            Send collaboration briefs directly with 0% platform commission.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] p-1">
            <button
              type="button"
              onClick={() => navigate('/discover')}
              className={`min-h-[36px] px-3 rounded-[7px] font-body text-[12px] font-semibold cursor-pointer ${
                !savedOnly ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
              }`}
            >
              All ({publicKits.length})
            </button>
            <button
              type="button"
              onClick={() => navigate('/brand/saved')}
              className={`min-h-[36px] px-3 rounded-[7px] font-body text-[12px] font-semibold cursor-pointer ${
                savedOnly ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
              }`}
            >
              Shortlist ({savedCreatorIds.length})
            </button>
          </div>

          <div className="inline-flex rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] p-1 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setCurrency('INR')}
              className={`min-h-[36px] px-3 rounded-[7px] cursor-pointer ${
                currency === 'INR' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
              }`}
            >
              INR ₹
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`min-h-[36px] px-3 rounded-[7px] cursor-pointer ${
                currency === 'USD' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
              }`}
            >
              USD $
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <section className="assay-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#686A70] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search creators by name, @handle, city, or niche..."
            className="w-full min-h-[44px] pl-10 pr-4 assay-input font-body text-[14px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'youtube', 'instagram', 'discord'] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => setPlatformFilter(plat)}
              className={`min-h-[42px] px-3.5 rounded-[10px] font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                platformFilter === plat
                  ? 'bg-[#111214] text-[#FAF8F5]'
                  : 'bg-[#FAF8F5] border border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
              }`}
            >
              {plat}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`min-h-[42px] px-3.5 rounded-[10px] font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer border ${
              verifiedOnly
                ? 'assay-stamp font-semibold'
                : 'bg-[#FAF8F5] border-[#E6E2D8] text-[#5C5E63]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verified Only
          </button>
        </div>
      </section>

      {/* Directory Grid */}
      {publicKitsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 assay-card animate-pulse bg-[#F3EFEA]" />
          ))}
        </div>
      ) : filteredCreators.length === 0 ? (
        <div className="assay-card p-10 text-center space-y-4">
          <h2 className="font-serif text-[28px] text-[#111214]">
            {savedOnly
              ? 'Your shortlist is empty'
              : 'No creators match these filters yet'}
          </h2>
          <p className="font-body text-[14px] text-[#5C5E63] max-w-md mx-auto">
            Try clearing filters, or inspect our live Sample Verified Kit to explore the full Kredo
            assay experience.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {(queryText || platformFilter !== 'all' || verifiedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setQueryText('');
                  setPlatformFilter('all');
                  setVerifiedOnly(false);
                }}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#D4CEC2] bg-[#FFFFFF] font-body text-[13px] font-semibold cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/kit/demo')}
              className="min-h-[44px] px-5 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              Inspect Sample Kit
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCreators.map((creator) => {
            const creatorUid = creator.ownerUid || creator.id;
            const saved = isCreatorSaved(creatorUid);
            const verifiedChannels = creator.channels.filter((c) => c.verified);
            const starting = getStartingPackagePrice(creator);

            return (
              <article
                key={creator.id}
                className="assay-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ResilientImage
                        src={creator.avatarUrl}
                        alt={creator.name}
                        className="w-12 h-12 rounded-[12px] object-cover border border-[#E6E2D8]"
                        fallbackInitials={creator.name.slice(0, 2).toUpperCase()}
                      />
                      <div className="min-w-0">
                        <h2 className="font-serif text-[24px] leading-none text-[#111214] truncate">
                          {creator.name}
                        </h2>
                        <p className="font-mono text-[11px] text-[#5C5E63] truncate mt-1">
                          {creator.handle}
                          {creator.location ? ` · ${creator.location}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <KredoHallmark size={40} verified={verifiedChannels.length > 0} />
                      <button
                        type="button"
                        onClick={() =>
                          saved ? removeSavedCreator(creatorUid) : saveCreator(creator)
                        }
                        aria-label={saved ? 'Remove from shortlist' : 'Save creator'}
                        className={`min-w-[38px] min-h-[38px] rounded-[8px] border flex items-center justify-center cursor-pointer transition-colors ${
                          saved
                            ? 'bg-[#EEF5F1] border-[#0E6B4B]/40 text-[#0E6B4B]'
                            : 'bg-[#FFFFFF] border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {creator.niches.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {creator.niches.slice(0, 3).map((n) => (
                        <span
                          key={n}
                          className="px-2 py-0.5 rounded-[5px] bg-[#F3EFEA] border border-[#E6E2D8] font-mono text-[10px] text-[#5C5E63]"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="font-body text-[13px] text-[#5C5E63] line-clamp-2 leading-relaxed">
                    {creator.bio || 'Verified creator media kit on Kredo.'}
                  </p>

                  {/* Hairline KPI ledger */}
                  <div className="grid grid-cols-3 divide-x divide-[#E6E2D8] assay-ledger overflow-hidden">
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase text-[#686A70]">Reach</p>
                      <p className="font-mono text-[14px] font-bold text-[#111214] tabular-nums">
                        {creator.totalReach}
                      </p>
                    </div>
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase text-[#686A70]">Avg Eng</p>
                      <p className="font-mono text-[14px] font-bold text-[#0E6B4B] tabular-nums">
                        {creator.avgEngagement}
                      </p>
                    </div>
                    <div className="p-2.5">
                      <p className="font-mono text-[9px] uppercase text-[#686A70]">From</p>
                      <p className="font-mono text-[14px] font-bold text-[#111214] tabular-nums">
                        {formatPrice(starting.inr, starting.usd, currency, true)}
                      </p>
                    </div>
                  </div>

                  {/* Platform pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    {creator.channels
                      .filter((c) => Boolean(c.handle) || c.verified)
                      .map((ch) => (
                        <span
                          key={ch.id}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] font-mono text-[10px] border ${
                            ch.verified
                              ? 'assay-stamp font-semibold'
                              : 'bg-[#FAF8F5] border-[#E6E2D8] text-[#5C5E63]'
                          }`}
                        >
                          <PlatformIcon platform={ch.platform} className="w-3 h-3" />
                          {ch.verified ? ch.metric1Value : ch.name}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E6E2D8]">
                  <button
                    type="button"
                    onClick={() => navigate(`/kit/${creator.slug}`)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    View Kit
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openPitch(creator)}
                    className="min-h-[44px] px-3 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Pitch
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
