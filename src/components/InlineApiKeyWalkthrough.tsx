import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Maximize2,
} from 'lucide-react';
import { API_KEY_GUIDES, ApiKeyGuideTab } from '../data/apiKeyGuides';
import { GuideSchematicPreview } from './ApiKeyGuideModal';

interface InlineApiKeyWalkthroughProps {
  isOpen: boolean;
  onToggle: () => void;
  activeTab: ApiKeyGuideTab;
  onTabChange: (tab: ApiKeyGuideTab) => void;
  onOpenFullGuide: (tab: ApiKeyGuideTab, stepIndex: number) => void;
}

export function InlineApiKeyWalkthrough({
  isOpen,
  onToggle,
  activeTab,
  onTabChange,
  onOpenFullGuide,
}: InlineApiKeyWalkthroughProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setStepIndex(0);
  }, [activeTab]);

  const guide = API_KEY_GUIDES[activeTab];
  const safeIndex = Math.min(stepIndex, guide.steps.length - 1);
  const currentStep = guide.steps[safeIndex];
  const hasWorkingImage = Boolean(
    currentStep.imageUrl && !brokenUrls[currentStep.imageUrl]
  );

  return (
    <div className="pt-4 border-t border-[#E6E2D8] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F5] border border-[#E6E2D8] rounded-[12px] px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-[8px] bg-[#EEF5F1] border border-[#0E6B4B]/25 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#0E6B4B]" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold">
              Step-by-Step Visual Walkthrough
            </p>
            <p className="font-body text-[13px] font-medium text-[#111214] truncate">
              YouTube Data API v3 (9 Google Cloud Console screenshots) · Instagram (RapidAPI 3-step guide)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenFullGuide(activeTab, safeIndex)}
            className="min-h-[38px] px-3.5 rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#0E6B4B]" />
            Full-Screen View
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            className="min-h-[38px] px-3.5 rounded-[8px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {isOpen ? (
              <>
                Hide Guide
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show Screenshots
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="bg-[#FAF8F5] border border-[#E6E2D8] rounded-[14px] p-4 sm:p-5 space-y-4">
          {/* Provider Tabs & Step Selector */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#E6E2D8]">
            <div
              role="tablist"
              aria-label="Inline API Key Visual Guides"
              className="inline-flex p-1 rounded-[10px] bg-[#EFECE5] border border-[#E6E2D8] gap-1 self-start"
            >
              {(['youtube', 'instagram'] as ApiKeyGuideTab[]).map((tabKey) => {
                const cfg = API_KEY_GUIDES[tabKey];
                const isActive = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(tabKey)}
                    className={`min-h-[36px] px-3.5 rounded-[8px] font-body text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8] shadow-xs'
                        : 'text-[#5C5E63] hover:text-[#111214]'
                    }`}
                  >
                    {cfg.tabLabel} ({cfg.steps.length})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5" aria-label="Inline guide steps">
              {guide.steps.map((step, idx) => {
                const isCurrent = idx === safeIndex;
                const isPast = idx < safeIndex;
                return (
                  <button
                    key={step.expectedFilename}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`Step ${step.stepNumber}: ${step.title}`}
                    className={`min-h-[32px] px-2.5 rounded-[8px] font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#111214] text-[#FAF8F5]'
                        : isPast
                        ? 'bg-[#EEF5F1] border border-[#0E6B4B]/25 text-[#0E6B4B]'
                        : 'bg-[#FFFFFF] border border-[#E6E2D8] text-[#5C5E63] hover:border-[#111214]'
                    }`}
                  >
                    {String(step.stepNumber).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Balanced 2-Column Visual Screenshot + Instructions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 aspect-video rounded-[12px] border border-[#E6E2D8] bg-[#FFFFFF] overflow-hidden relative">
              {hasWorkingImage && currentStep.imageUrl ? (
                <button
                  type="button"
                  onClick={() => onOpenFullGuide(activeTab, safeIndex)}
                  aria-label={`Expand step ${currentStep.stepNumber} screenshot`}
                  className="group w-full h-full relative block bg-[#111214] cursor-zoom-in"
                >
                  <img
                    src={currentStep.imageUrl}
                    alt={`Step ${currentStep.stepNumber}: ${currentStep.title}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenUrls((prev) => ({
                        ...prev,
                        [currentStep.imageUrl!]: true,
                      }))
                    }
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute top-3 right-3 px-2.5 py-1.5 rounded-[8px] bg-[#FFFFFF]/95 border border-[#E6E2D8] text-[#111214] font-mono text-[10px] font-semibold inline-flex items-center gap-1.5 shadow-sm group-hover:bg-[#FFFFFF]">
                    <Maximize2 className="w-3 h-3 text-[#0E6B4B]" />
                    Zoom Screenshot
                  </span>
                </button>
              ) : (
                <GuideSchematicPreview tab={activeTab} step={currentStep} />
              )}
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E6E2D8] rounded-[12px] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold tabular-nums">
                    Step {String(currentStep.stepNumber).padStart(2, '0')} of{' '}
                    {String(guide.steps.length).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[10px] text-[#686A70]">
                    Key: <code className="text-[#111214] font-semibold">{guide.keyFormatHint}</code>
                  </span>
                </div>

                <h3 className="font-serif text-[24px] leading-tight text-[#111214]">
                  {currentStep.title}
                </h3>

                <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
                  {currentStep.instruction}
                </p>

                {currentStep.highlightSnippet && (
                  <div className="rounded-[8px] bg-[#FAF8F5] border border-[#E6E2D8] px-3 py-2 font-mono text-[11px] text-[#111214]">
                    Look for:{' '}
                    <span className="text-[#0E6B4B] font-semibold">
                      {currentStep.highlightSnippet}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#E6E2D8]">
                <a
                  href={currentStep.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[40px] px-4 rounded-[10px] bg-[#EEF5F1] border border-[#0E6B4B]/30 hover:border-[#0E6B4B] text-[#0E6B4B] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {currentStep.actionLabel}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                    className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safeIndex === guide.steps.length - 1}
                    onClick={() =>
                      setStepIndex((prev) => Math.min(guide.steps.length - 1, prev + 1))
                    }
                    className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next Step
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
