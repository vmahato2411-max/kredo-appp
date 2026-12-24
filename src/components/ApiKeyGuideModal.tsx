import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  X,
} from 'lucide-react';
import {
  API_KEY_GUIDES,
  ApiKeyGuideStep,
  ApiKeyGuideTab,
} from '../data/apiKeyGuides';

interface ApiKeyGuideModalProps {
  isOpen: boolean;
  initialTab?: ApiKeyGuideTab;
  initialStepIndex?: number;
  onClose: () => void;
}

export function GuideSchematicPreview({
  tab,
  step,
}: {
  tab: ApiKeyGuideTab;
  step: ApiKeyGuideStep;
}) {
  const filenameTag = `public/guides/${step.expectedFilename}`;

  if (tab === 'instagram' && step.stepNumber === 2) {
    return (
      <div className="w-full h-full bg-[#FAF8F5] flex flex-col justify-between p-3 sm:p-4">
        <svg
          viewBox="0 0 800 410"
          role="img"
          aria-label="Schematic preview: RapidAPI Pricing tab and Subscribe to Test button"
          className="w-full h-full rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF]"
        >
          {/* Top RapidAPI Header */}
          <rect x="0" y="0" width="800" height="44" fill="#F3EFEA" />
          <line x1="0" y1="44" x2="800" y2="44" stroke="#E6E2D8" />
          <text x="20" y="27" fontFamily="monospace" fontSize="13" fontWeight="700" fill="#111214">
            RapidAPI · instagram-scraper-stable-api
          </text>

          {/* Tabs Bar */}
          <text x="24" y="72" fontFamily="sans-serif" fontSize="12" fill="#686A70">
            Endpoints
          </text>
          <text x="104" y="72" fontFamily="sans-serif" fontSize="12" fontWeight="700" fill="#0E6B4B">
            Pricing
          </text>
          <line x1="100" y1="80" x2="148" y2="80" stroke="#0E6B4B" strokeWidth="2.5" />
          <text x="172" y="72" fontFamily="sans-serif" fontSize="12" fill="#686A70">
            Discussions
          </text>
          <line x1="0" y1="81" x2="800" y2="81" stroke="#E6E2D8" />

          {/* Pricing Columns */}
          {/* Basic Free Card */}
          <rect x="44" y="108" width="220" height="270" rx="10" fill="#FFFFFF" stroke="#0E6B4B" strokeWidth="1.5" />
          <text x="64" y="140" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#0E6B4B">
            BASIC (FREE TIER)
          </text>
          <text x="64" y="172" fontFamily="sans-serif" fontSize="24" fontWeight="700" fill="#111214">
            $0.00 / mo
          </text>
          <text x="64" y="200" fontFamily="sans-serif" fontSize="11" fill="#5C5E63">
            Includes free monthly quota
          </text>
          <text x="64" y="220" fontFamily="sans-serif" fontSize="11" fill="#5C5E63">
            No charge for verification tests
          </text>

          {/* Subscribe Button Highlighted in Red */}
          <rect x="64" y="302" width="180" height="40" rx="8" fill="#111214" />
          <text x="154" y="327" textAnchor="middle" fontFamily="sans-serif" fontSize="12" fontWeight="600" fill="#FAF8F5">
            Subscribe to Test
          </text>
          <rect
            x="57"
            y="295"
            width="194"
            height="54"
            rx="10"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
          />

          {/* Pro & Ultra Schematic Cards */}
          <rect x="290" y="108" width="220" height="270" rx="10" fill="#FAF8F5" stroke="#E6E2D8" />
          <text x="310" y="140" fontFamily="monospace" fontSize="11" fill="#686A70">
            PRO
          </text>
          <text x="310" y="172" fontFamily="sans-serif" fontSize="22" fontWeight="600" fill="#686A70">
            Paid Plan
          </text>
          <rect x="310" y="302" width="180" height="40" rx="8" fill="#E6E2D8" />

          <rect x="536" y="108" width="220" height="270" rx="10" fill="#FAF8F5" stroke="#E6E2D8" />
          <text x="556" y="140" fontFamily="monospace" fontSize="11" fill="#686A70">
            ULTRA
          </text>
          <text x="556" y="172" fontFamily="sans-serif" fontSize="22" fontWeight="600" fill="#686A70">
            Paid Plan
          </text>
          <rect x="556" y="302" width="180" height="40" rx="8" fill="#E6E2D8" />

          {/* Red Directional Arrow */}
          <line x1="342" y1="250" x2="260" y2="314" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
          <polygon points="254,319 273,318 263,302" fill="#DC2626" />
          <rect x="348" y="226" width="196" height="30" rx="6" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1.5" />
          <text x="446" y="246" textAnchor="middle" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#DC2626">
            Click Free Plan Subscribe
          </text>
        </svg>
        <div className="pt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[#686A70]">
          <span>Schematic UI preview · awaiting RapidAPI screenshot</span>
          <span>{filenameTag}</span>
        </div>
      </div>
    );
  }

  if (tab === 'instagram') {
    return (
      <div className="w-full h-full bg-[#FAF8F5] flex flex-col justify-between p-3 sm:p-4">
        <svg
          viewBox="0 0 800 410"
          role="img"
          aria-label="Schematic preview: RapidAPI Endpoints x-rapidapi-key header"
          className="w-full h-full rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF]"
        >
          {/* Header */}
          <rect x="0" y="0" width="800" height="44" fill="#F3EFEA" />
          <line x1="0" y1="44" x2="800" y2="44" stroke="#E6E2D8" />
          <text x="20" y="27" fontFamily="monospace" fontSize="13" fontWeight="700" fill="#111214">
            RapidAPI · Endpoints
          </text>

          {/* Left Sidebar Endpoints */}
          <rect x="0" y="44" width="190" height="366" fill="#FAF8F5" />
          <line x1="190" y1="44" x2="190" y2="410" stroke="#E6E2D8" />
          <rect x="14" y="64" width="162" height="28" rx="6" fill="#EEF5F1" />
          <text x="24" y="82" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#0E6B4B">
            GET Account Info v2
          </text>
          <text x="24" y="114" fontFamily="monospace" fontSize="11" fill="#686A70">
            GET User Posts
          </text>

          {/* Center Parameters Panel */}
          <text x="214" y="76" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#111214">
            Header Parameters
          </text>
          <rect x="214" y="94" width="250" height="118" rx="8" fill="#FAF8F5" stroke="#E6E2D8" />
          <text x="230" y="122" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#111214">
            X-RapidAPI-Key
          </text>
          <rect x="230" y="134" width="218" height="32" rx="6" fill="#FFFFFF" stroke="#D4CEC2" />
          <text x="242" y="154" fontFamily="monospace" fontSize="11" fill="#111214">
            8f9c2a1b44msh...copy
          </text>
          <text x="230" y="192" fontFamily="monospace" fontSize="10" fill="#686A70">
            X-RapidAPI-Host: instagram-scraper...
          </text>

          {/* Red Highlight around X-RapidAPI-Key */}
          <rect
            x="222"
            y="104"
            width="234"
            height="68"
            rx="8"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
          />

          {/* Right Code Snippets */}
          <rect x="484" y="64" width="292" height="314" rx="10" fill="#F3EFEA" stroke="#E6E2D8" />
          <text x="504" y="92" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#111214">
            Code Snippets (JavaScript / cURL)
          </text>
          <text x="504" y="124" fontFamily="monospace" fontSize="10" fill="#5C5E63">
            headers: &#123;
          </text>
          <rect x="504" y="134" width="254" height="24" rx="4" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2.5" />
          <text x="512" y="150" fontFamily="monospace" fontSize="10" fontWeight="700" fill="#111214">
            &apos;x-rapidapi-key&apos;: &apos;8f9c2a1b44...&apos;
          </text>
          <text x="504" y="178" fontFamily="monospace" fontSize="10" fill="#5C5E63">
            &#125;
          </text>

          {/* Red Arrow */}
          <line x1="340" y1="252" x2="340" y2="184" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
          <polygon points="340,175 330,192 350,192" fill="#DC2626" />
          <rect x="234" y="256" width="212" height="30" rx="6" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1.5" />
          <text x="340" y="275" textAnchor="middle" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#DC2626">
            Copy x-rapidapi-key String
          </text>
        </svg>
        <div className="pt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[#686A70]">
          <span>Schematic UI preview · awaiting RapidAPI screenshot</span>
          <span>{filenameTag}</span>
        </div>
      </div>
    );
  }

  // Generic Google Cloud schematic fallback if an asset fails to load
  return (
    <div className="w-full h-full bg-[#FAF8F5] flex flex-col justify-between p-3 sm:p-4">
      <svg
        viewBox="0 0 800 410"
        role="img"
        aria-label={`Schematic preview for ${step.title}`}
        className="w-full h-full rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF]"
      >
        <rect x="0" y="0" width="800" height="44" fill="#F3EFEA" />
        <line x1="0" y1="44" x2="800" y2="44" stroke="#E6E2D8" />
        <text x="20" y="27" fontFamily="monospace" fontSize="13" fontWeight="700" fill="#111214">
          Google Cloud Console · Step {step.stepNumber}
        </text>
        <rect x="80" y="105" width="640" height="220" rx="12" fill="#FAF8F5" stroke="#E6E2D8" />
        <text x="400" y="185" textAnchor="middle" fontFamily="serif" fontSize="26" fill="#111214">
          {step.title}
        </text>
        <rect x="260" y="218" width="280" height="44" rx="8" fill="#FFFFFF" stroke="#DC2626" strokeWidth="3" />
        <text x="400" y="245" textAnchor="middle" fontFamily="monospace" fontSize="12" fontWeight="700" fill="#DC2626">
          {step.highlightSnippet || step.actionLabel}
        </text>
        <line x1="400" y1="305" x2="400" y2="270" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
        <polygon points="400,263 391,278 409,278" fill="#DC2626" />
      </svg>
      <div className="pt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[#686A70]">
        <span>Schematic UI preview</span>
        <span>{filenameTag}</span>
      </div>
    </div>
  );
}

export function ApiKeyGuideModal({
  isOpen,
  initialTab = 'youtube',
  initialStepIndex = 0,
  onClose,
}: ApiKeyGuideModalProps) {
  const [activeTab, setActiveTab] = useState<ApiKeyGuideTab>(initialTab);
  const [stepIndex, setStepIndex] = useState(initialStepIndex);
  const [zoomed, setZoomed] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    const maxIndex = Math.max(0, API_KEY_GUIDES[initialTab].steps.length - 1);
    setStepIndex(Math.min(Math.max(0, initialStepIndex), maxIndex));
    setZoomed(false);
  }, [isOpen, initialTab, initialStepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) {
          setZoomed(false);
        } else {
          onClose();
        }
        return;
      }
      if (zoomed) return;
      const steps = API_KEY_GUIDES[activeTab].steps;
      if (e.key === 'ArrowRight') {
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeTab, zoomed, onClose]);

  if (!isOpen) return null;

  const guide = API_KEY_GUIDES[activeTab];
  const safeIndex = Math.min(stepIndex, guide.steps.length - 1);
  const currentStep = guide.steps[safeIndex];
  const hasWorkingImage = Boolean(
    currentStep.imageUrl && !brokenUrls[currentStep.imageUrl]
  );

  const handleSelectTab = (nextTab: ApiKeyGuideTab) => {
    setActiveTab(nextTab);
    setStepIndex(0);
    setZoomed(false);
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111214]/45 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-guide-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-4xl bg-[#FFFFFF] border border-[#E6E2D8] rounded-[16px] shadow-2xl overflow-hidden my-auto">
          {/* Header */}
          <div className="px-5 sm:px-7 py-5 bg-[#FAF8F5] border-b border-[#E6E2D8] flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
                Step-by-Step Verification Setup
              </p>
              <h2
                id="api-guide-modal-title"
                className="font-serif text-[26px] sm:text-[32px] leading-[1.08] text-[#111214]"
              >
                {guide.heading}
              </h2>
              <p className="font-body text-[13px] text-[#5C5E63] max-w-2xl">
                {guide.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close API Key Guide"
              className="min-w-[40px] min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#111214] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2-Tab Switcher & Step Progress Strip */}
          <div className="px-5 sm:px-7 py-4 bg-[#FFFFFF] border-b border-[#E6E2D8] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="API Key Provider Guides"
                className="inline-flex p-1 rounded-[10px] bg-[#F3EFEA] border border-[#E6E2D8] gap-1"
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
                      onClick={() => handleSelectTab(tabKey)}
                      className={`min-h-[36px] px-3.5 rounded-[8px] font-body text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8] shadow-xs'
                          : 'text-[#5C5E63] hover:text-[#111214]'
                      }`}
                    >
                      {cfg.tabLabel}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-[11px] text-[#686A70] tabular-nums">
                Step {currentStep.stepNumber} of {guide.steps.length} · Key format:{' '}
                <code className="text-[#0E6B4B] font-semibold">{guide.keyFormatHint}</code>
              </span>
            </div>

            {/* Step Progress Strip */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              aria-label="Guide steps"
            >
              {guide.steps.map((step, idx) => {
                const isCurrent = idx === safeIndex;
                const isPast = idx < safeIndex;
                return (
                  <button
                    key={step.expectedFilename}
                    type="button"
                    onClick={() => {
                      setStepIndex(idx);
                      setZoomed(false);
                    }}
                    className={`min-h-[32px] px-2.5 rounded-[8px] font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#111214] text-[#FAF8F5]'
                        : isPast
                        ? 'bg-[#EEF5F1] border border-[#0E6B4B]/25 text-[#0E6B4B]'
                        : 'bg-[#FAF8F5] border border-[#E6E2D8] text-[#5C5E63] hover:border-[#111214]'
                    }`}
                  >
                    {String(step.stepNumber).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Step Body */}
          <div className="p-5 sm:p-7 space-y-5 bg-[#FAF8F5]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-[#FFFFFF] border border-[#E6E2D8] rounded-[12px] p-4 sm:p-5">
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold">
                  Step {String(currentStep.stepNumber).padStart(2, '0')}
                </span>
                <h3 className="font-serif text-[22px] sm:text-[25px] leading-tight text-[#111214]">
                  {currentStep.title}
                </h3>
                <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
                  {currentStep.instruction}
                </p>
              </div>

              <a
                href={currentStep.actionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {currentStep.actionLabel}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* 16:9 Visual Frame */}
            <div className="aspect-video w-full rounded-[12px] border border-[#E6E2D8] bg-[#FFFFFF] overflow-hidden relative">
              {hasWorkingImage && currentStep.imageUrl ? (
                <button
                  type="button"
                  onClick={() => setZoomed(true)}
                  aria-label={`Zoom step ${currentStep.stepNumber} screenshot`}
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
                    <Maximize2 className="w-3 h-3" />
                    Click to zoom
                  </span>
                </button>
              ) : (
                <GuideSchematicPreview tab={activeTab} step={currentStep} />
              )}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="min-h-[42px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <span className="font-mono text-[10px] text-[#686A70]">
                {hasWorkingImage
                  ? 'Click screenshot to inspect full screen'
                  : `Target asset: public/guides/${currentStep.expectedFilename}`}
              </span>

              {safeIndex < guide.steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStepIndex((prev) => Math.min(guide.steps.length - 1, prev + 1))
                  }
                  className="min-h-[42px] px-5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next Step
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 rounded-[10px] bg-[#0E6B4B] hover:bg-[#0B553B] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Done · Paste Key
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Click-to-Zoom Lightbox */}
      {zoomed && hasWorkingImage && currentStep.imageUrl && (
        <div
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-[#111214]/85 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed screenshot: ${currentStep.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomed(false);
          }}
        >
          <div className="relative max-w-6xl w-full bg-[#FFFFFF] border border-[#E6E2D8] rounded-[14px] overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#FAF8F5] border-b border-[#E6E2D8] flex items-center justify-between gap-3">
              <p className="font-mono text-[12px] font-semibold text-[#111214]">
                Step {currentStep.stepNumber}: {currentStep.title}
              </p>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Close zoomed screenshot"
                className="min-w-[36px] min-h-[36px] rounded-[8px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#111214] flex items-center justify-center text-[#111214] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#111214] max-h-[82vh] flex items-center justify-center">
              <img
                src={currentStep.imageUrl}
                alt={`Zoomed Step ${currentStep.stepNumber}: ${currentStep.title}`}
                referrerPolicy="no-referrer"
                className="w-full max-h-[82vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
