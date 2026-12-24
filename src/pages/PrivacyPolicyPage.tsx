import React from 'react';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';
import { useUi } from '../context/UiContext';

export function PrivacyPolicyPage() {
  const { openCookieSettings } = useUi();

  return (
    <LegalPageShell
      eyebrow="Privacy Policy (India DPDP Act 2023)"
      title="Data Privacy &amp; Grievance Notice"
      subtitle={`Issued by ${LEGAL_CONFIG.legalEntityName}. We collect only the minimum creator, public telemetry, and inquiry data necessary to operate verified media kits.`}
    >
      <section className="assay-card p-6 sm:p-8 space-y-4">
        <h2 className="font-serif text-[28px] text-[#111214]">1. Data We Process &amp; Purpose</h2>
        <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
          Under India’s Digital Personal Data Protection Act, 2023 (DPDP Act), Kredo processes account
          identifiers (email, UID, display name), creator kit fields you publish, uploaded portraits
          and case-study covers, public channel metrics retrieved during Bio-Code checks, and direct
          brand collaboration briefs submitted via inquiry forms.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={openCookieSettings}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
          >
            Manage Cookie &amp; Analytics Preferences
          </button>
        </div>
      </section>

      <section className="assay-card p-6 sm:p-8 space-y-4">
        <h2 className="font-serif text-[28px] text-[#111214]">2. Active Third-Party Sub-Processors</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-body text-[13px]">
            <thead>
              <tr className="border-b border-[#E6E2D8] font-mono text-[10px] uppercase text-[#686A70]">
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Purpose</th>
                <th className="py-2.5">Data Processed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D8]">
              {LEGAL_CONFIG.activeThirdPartyServices.map((svc) => (
                <tr key={svc.name}>
                  <td className="py-3 pr-4 font-semibold text-[#111214]">{svc.name}</td>
                  <td className="py-3 pr-4 text-[#5C5E63]">{svc.provider}</td>
                  <td className="py-3 pr-4 text-[#5C5E63]">{svc.purpose}</td>
                  <td className="py-3 text-[#5C5E63]">{svc.dataProcessed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="grievance" className="assay-card p-6 sm:p-8 space-y-4">
        <span className="inline-flex px-2.5 py-1 rounded-[6px] assay-stamp font-mono text-[10px] font-semibold">
          IT ACT 2000 &amp; DPDP ACT 2023 GRIEVANCE REDRESSAL
        </span>
        <h2 className="font-serif text-[28px] text-[#111214]">3. Grievance Officer</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-[13px]">
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Officer Name</dt>
            <dd className="mt-1 font-semibold text-[#111214]">{LEGAL_CONFIG.grievanceOfficer.name}</dd>
            <dd className="font-mono text-[11px] text-[#5C5E63]">
              {LEGAL_CONFIG.grievanceOfficer.designation}
            </dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Contact</dt>
            <dd className="mt-1 font-mono text-[12px] text-[#111214]">
              {LEGAL_CONFIG.grievanceOfficer.email}
            </dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">Office Address</dt>
            <dd className="mt-1 text-[#111214]">{LEGAL_CONFIG.grievanceOfficer.address}</dd>
          </div>
          <div className="assay-inset p-4">
            <dt className="font-mono text-[10px] uppercase text-[#686A70]">SLAs</dt>
            <dd className="mt-1 text-[#111214]">
              Acknowledgement: {LEGAL_CONFIG.grievanceOfficer.acknowledgementSla}
            </dd>
            <dd className="text-[#5C5E63]">
              Resolution: {LEGAL_CONFIG.grievanceOfficer.resolutionSla}
            </dd>
          </div>
        </dl>
      </section>
    </LegalPageShell>
  );
}
