import React from 'react';
import { KredoHallmark } from '../components/KredoLogo';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';
import { useUi } from '../context/UiContext';

export function AboutPage() {
  const { navigate } = useUi();

  return (
    <LegalPageShell
      eyebrow="About Kredo"
      title="The Assay Office for Creator Partnerships"
      subtitle="Kredo replaces static PDF screenshots with cryptographic Bio-Code ownership proof and read-only live API telemetry."
    >
      <section className="assay-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <h2 className="font-serif text-[28px] text-[#111214]">Built for verifiable trust</h2>
          <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
            Every creator kit on Kredo separates creator-authored positioning (bio, case studies,
            dual-currency rate cards) from strictly read-only channel statistics synced directly
            from YouTube Data API v3, Instagram public lookups, and Discord Guild APIs.
          </p>
        </div>
        <KredoHallmark size={70} verified />
      </section>

      <section className="assay-card p-6 sm:p-8 space-y-4">
        <h2 className="font-serif text-[26px] text-[#111214]">Registered Operator Disclosure</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-[13px]">
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Legal Entity</dt>
            <dd className="mt-1 font-medium text-[#111214]">{LEGAL_CONFIG.legalEntityName}</dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Registration</dt>
            <dd className="mt-1 font-mono text-[12px] text-[#111214]">
              {LEGAL_CONFIG.registrationNumber}
            </dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Registered Office</dt>
            <dd className="mt-1 text-[#111214]">{LEGAL_CONFIG.registeredAddress}</dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Support Desk</dt>
            <dd className="mt-1 font-mono text-[12px] text-[#111214]">
              {LEGAL_CONFIG.supportEmail} · {LEGAL_CONFIG.workingHours}
            </dd>
          </div>
        </dl>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/kit/demo')}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
          >
            Inspect Sample Kit →
          </button>
        </div>
      </section>
    </LegalPageShell>
  );
}
