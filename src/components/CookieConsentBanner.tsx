import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { useUi } from '../context/UiContext';

export function CookieConsentBanner() {
  const {
    cookieConsent,
    cookieModalOpen,
    openCookieSettings,
    closeCookieSettings,
    updateCookieConsent,
    navigate,
  } = useUi();

  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    cookieConsent?.analytics ?? false
  );

  useEffect(() => {
    setAnalyticsEnabled(cookieConsent?.analytics ?? false);
  }, [cookieConsent, cookieModalOpen]);

  return (
    <>
      {!cookieConsent && !cookieModalOpen && (
        <div
          role="dialog"
          aria-label="Cookie preferences"
          className="no-print fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 assay-card p-5 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-[10px] assay-inset flex items-center justify-center shrink-0">
              <Cookie className="w-4 h-4 text-[#0E6B4B]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70]">
                Privacy &amp; Cookies (DPDP 2023)
              </p>
              <p className="mt-1 font-body text-[13px] text-[#5C5E63] leading-relaxed">
                Essential storage powers Firebase login and kit drafts. Optional analytics remain
                disabled until you opt in.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="underline text-[#111214] font-medium cursor-pointer"
                >
                  Privacy Policy
                </button>
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateCookieConsent(true)}
                  className="min-h-[40px] px-3.5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[12px] font-semibold cursor-pointer transition-colors"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={() => updateCookieConsent(false)}
                  className="min-h-[40px] px-3.5 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:bg-[#F3EFEA] text-[#111214] font-body text-[12px] font-medium cursor-pointer transition-colors"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="min-h-[40px] px-3 rounded-[10px] text-[#5C5E63] hover:text-[#111214] font-body text-[12px] font-medium cursor-pointer"
                >
                  Customize
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cookieModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111214]/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-settings-title"
        >
          <div className="w-full max-w-lg assay-card p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-[10px] assay-stamp flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h2 id="cookie-settings-title" className="font-serif text-[26px] leading-none text-[#111214]">
                    Cookie Preferences
                  </h2>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70] mt-1">
                    Granular Consent Controls
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCookieSettings}
                aria-label="Close cookie settings"
                className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E6E2D8] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="assay-inset p-4 flex items-start justify-between gap-4">
                <div>
                  <p className="font-body text-[13px] font-semibold text-[#111214]">
                    Strictly Necessary Storage
                  </p>
                  <p className="font-body text-[12px] text-[#5C5E63] mt-0.5">
                    Required for Firebase Authentication, security state, and saving kit preferences.
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-1 rounded-[6px] assay-stamp shrink-0">
                  Always Active
                </span>
              </div>

              <label className="assay-ledger p-4 flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <p className="font-body text-[13px] font-semibold text-[#111214]">
                    Product Telemetry &amp; Analytics
                  </p>
                  <p className="font-body text-[12px] text-[#5C5E63] mt-0.5">
                    Aggregated feature usage counts inside Kredo. Disabled by default.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 w-5 h-5 accent-[#0E6B4B] cursor-pointer shrink-0"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E6E2D8]">
              <button
                type="button"
                onClick={() => updateCookieConsent(false)}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#D4CEC2] bg-[#FFFFFF] hover:bg-[#F3EFEA] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => updateCookieConsent(analyticsEnabled)}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
