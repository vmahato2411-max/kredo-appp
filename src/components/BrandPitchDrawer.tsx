import React, { useEffect, useState } from 'react';
import { CheckCircle2, Send, X } from 'lucide-react';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { CONSENT_CHECKBOX_LABEL, trackConsentedUsageMetric } from '../utils/cookieConsent';
import { formatPrice } from '../utils/kitExportLogic';

export function BrandPitchDrawer() {
  const {
    pitchTarget,
    pitchDefaultPackageId,
    closePitch,
    currency,
    pushToast,
    navigate,
  } = useUi();
  const { submitBrandInquiry } = useKitfolio();

  const [brandName, setBrandName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [timeline, setTimeline] = useState('Within 2–4 weeks');
  const [notes, setNotes] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!pitchTarget) return;
    setBrandName('');
    setContactEmail('');
    setTimeline('Within 2–4 weeks');
    setNotes('');
    setConsentChecked(false);
    setSubmitted(false);
    setErrorMsg('');
    const initialPkg =
      pitchDefaultPackageId || pitchTarget.packages[0]?.id || 'custom';
    setSelectedPkgId(initialPkg);
  }, [pitchTarget, pitchDefaultPackageId]);

  if (!pitchTarget) return null;

  const selectedPackage = pitchTarget.packages.find((p) => p.id === selectedPkgId);
  const budgetInr = selectedPackage?.priceInr ?? 25000;
  const budgetUsd = selectedPackage?.priceUsd ?? 300;
  const packageTitle = selectedPackage?.title || 'Custom Collaboration Brief';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!brandName.trim() || !contactEmail.trim() || !notes.trim()) {
      setErrorMsg('Please complete brand name, contact email, and campaign brief notes.');
      return;
    }
    if (!consentChecked) {
      setErrorMsg('Please confirm the Privacy & Terms consent checkbox before submitting.');
      return;
    }

    if (pitchTarget.id === 'demo-kredo-creator' || pitchTarget.slug === 'demo') {
      setSubmitted(true);
      pushToast(
        'Demo Mode — In a live kit, this pitch goes straight to the creator’s Inquiries inbox.',
        'info'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitBrandInquiry({
        kitId: pitchTarget.ownerUid || pitchTarget.id,
        creatorUsername: pitchTarget.slug,
        brandName: brandName.trim(),
        contactEmail: contactEmail.trim(),
        packageTitle,
        campaignType: packageTitle,
        deliverables: selectedPackage?.description || packageTitle,
        budgetRange: formatPrice(budgetInr, budgetUsd, currency),
        budgetInr,
        budgetUsd,
        timeline: timeline.trim() || 'Flexible',
        notes: notes.trim(),
      });
      trackConsentedUsageMetric('brand_drawer_pitch_sent');
      setSubmitted(true);
      pushToast(`Campaign brief sent to ${pitchTarget.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send campaign brief.';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#111214]/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pitch-drawer-title"
    >
      <div className="w-full max-w-lg h-full bg-[#FFFFFF] border-l border-[#E6E2D8] flex flex-col overflow-y-auto">
        <div className="px-6 py-5 border-b border-[#E6E2D8] flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
              Direct Collaboration Brief · 0% Commission
            </p>
            <h2 id="pitch-drawer-title" className="font-serif text-[28px] leading-tight text-[#111214]">
              Pitch {pitchTarget.name}
            </h2>
            <p className="font-mono text-[11px] text-[#686A70] mt-0.5">
              {pitchTarget.handle} · Typical reply {pitchTarget.responseTime}
            </p>
          </div>
          <button
            type="button"
            onClick={closePitch}
            aria-label="Close pitch drawer"
            className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E6E2D8] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex-1">
          {submitted ? (
            <div className="assay-inset p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full assay-stamp mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-[28px] text-[#111214]">Brief Dispatched</h3>
              <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
                {pitchTarget.slug === 'demo'
                  ? 'Demo Mode — In a live kit, this pitch goes straight to the creator’s Inquiries inbox.'
                  : `Your brief has been logged in ${pitchTarget.name}’s Creator Inquiries inbox.`}
              </p>
              <button
                type="button"
                onClick={closePitch}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 font-body text-[13px] text-[#B42318]"
                >
                  {errorMsg}
                </div>
              )}

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Brand / Agency Name *
                </span>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Keychron India"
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
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="partnerships@brand.com"
                  className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Package / Deliverable
                </span>
                <select
                  value={selectedPkgId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                >
                  {pitchTarget.packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.title} ({formatPrice(pkg.priceInr, pkg.priceUsd, currency)})
                    </option>
                  ))}
                  <option value="custom">Custom Collaboration Brief</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Target Launch Window
                </span>
                <input
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="e.g. Jan 2027"
                  className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Campaign Objectives &amp; Deliverables *
                </span>
                <textarea
                  rows={4}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share product launch details, key talking points, usage rights, and timelines..."
                  className="w-full p-3.5 assay-input font-body text-[14px]"
                />
              </label>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0E6B4B] cursor-pointer shrink-0"
                />
                <span className="font-body text-[12px] text-[#5C5E63] leading-relaxed">
                  {CONSENT_CHECKBOX_LABEL}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      closePitch();
                      navigate('/privacy');
                    }}
                    className="underline text-[#111214] cursor-pointer"
                  >
                    Privacy
                  </button>{' '}
                  ·{' '}
                  <button
                    type="button"
                    onClick={() => {
                      closePitch();
                      navigate('/terms');
                    }}
                    className="underline text-[#111214] cursor-pointer"
                  >
                    Terms
                  </button>
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-5 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Dispatching Brief...' : 'Send Campaign Brief'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
