import React, { useState } from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import { useUi } from '../context/UiContext';
import { formatPrice, getStartingPackagePrice, getTopPlatformStat } from '../utils/kitExportLogic';
import { exportStoryFlexPng } from '../utils/kredoUiState';
import { KredoHallmark } from './KredoLogo';
import { ResilientImage } from './ResilientImage';

export function StoryFlexModal() {
  const { storyFlexCreator, closeStoryFlex, currency, pushToast } = useUi();
  const [exporting, setExporting] = useState(false);

  if (!storyFlexCreator) return null;

  const starting = getStartingPackagePrice(storyFlexCreator);
  const topStat = getTopPlatformStat(storyFlexCreator);
  const verifiedCount = storyFlexCreator.channels.filter((c) => c.verified).length;

  const handleDownload = async () => {
    setExporting(true);
    try {
      await exportStoryFlexPng(storyFlexCreator, currency);
      pushToast('9:16 Story Card PNG downloaded.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to export Story Card.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111214]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
    >
      <div className="w-full max-w-md assay-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              9:16 Story Export (1080 × 1920)
            </p>
            <h2 id="story-modal-title" className="font-serif text-[26px] leading-tight text-[#111214]">
              Creator Story Card
            </h2>
          </div>
          <button
            type="button"
            onClick={closeStoryFlex}
            aria-label="Close story card modal"
            className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E6E2D8] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="assay-inset p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ResilientImage
                src={storyFlexCreator.avatarUrl}
                alt={storyFlexCreator.name}
                className="w-12 h-12 rounded-[10px] object-cover border border-[#E6E2D8]"
                fallbackInitials={storyFlexCreator.name.slice(0, 2).toUpperCase()}
              />
              <div className="min-w-0">
                <p className="font-serif text-[22px] leading-none text-[#111214] truncate">
                  {storyFlexCreator.name}
                </p>
                <p className="font-mono text-[11px] text-[#5C5E63] truncate mt-1">
                  {storyFlexCreator.handle}
                </p>
              </div>
            </div>
            <KredoHallmark size={48} verified={verifiedCount > 0} />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="assay-ledger p-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                Verified Reach
              </p>
              <p className="font-mono text-[18px] font-bold text-[#111214] mt-0.5">
                {storyFlexCreator.totalReach}
              </p>
            </div>
            <div className="assay-ledger p-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                Collabs From
              </p>
              <p className="font-mono text-[18px] font-bold text-[#111214] mt-0.5">
                {formatPrice(starting.inr, starting.usd, currency, true)}
              </p>
            </div>
          </div>

          <div className="assay-ledger p-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
              {topStat.platformLabel} · {topStat.metricValue}
            </span>
            <span className="font-mono text-[10px] font-semibold text-[#0E6B4B]">
              {storyFlexCreator.bioCode}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleDownload}
          className="w-full min-h-[46px] px-5 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Rendering 1080×1920 PNG...' : 'Download Story PNG'}
        </button>
      </div>
    </div>
  );
}
