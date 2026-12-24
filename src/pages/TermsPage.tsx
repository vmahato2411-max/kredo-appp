import React from 'react';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';

export function TermsPage() {
  return (
    <LegalPageShell
      eyebrow="Terms &amp; Conditions"
      title="Terms of Service"
      subtitle={`Governing access to ${LEGAL_CONFIG.brandName} (${LEGAL_CONFIG.domain}) operated by ${LEGAL_CONFIG.legalEntityName}.`}
    >
      <section className="assay-card p-6 sm:p-8 space-y-4 font-body text-[14px] text-[#5C5E63] leading-relaxed">
        <h2 className="font-serif text-[28px] text-[#111214]">1. Account &amp; Ownership Integrity</h2>
        <p>
          Creators may only link and verify social channels they own or are authorized to represent.
          Misrepresenting ownership, spoofing third-party Bio-Codes, or attempting to tamper with
          read-only API telemetry will result in immediate suspension.
        </p>

        <h2 className="font-serif text-[28px] text-[#111214] pt-2">2. Direct Collaboration Responsibility</h2>
        <p>
          Brands and creators negotiate deliverables, intellectual property licensing, payment
          schedules, and GST invoicing directly with one another. Kredo provides the verified
          media kit and inquiry routing workspace only.
        </p>

        <h2 className="font-serif text-[28px] text-[#111214] pt-2">3. Governing Law &amp; Jurisdiction</h2>
        <p>
          These Terms are governed by the laws of India, including the Information Technology Act,
          2000 and the Digital Personal Data Protection Act, 2023. Subject to applicable consumer
          protection rules, courts in{' '}
          <strong className="text-[#111214]">{LEGAL_CONFIG.jurisdictionCity}</strong> shall have
          jurisdiction.
        </p>
      </section>
    </LegalPageShell>
  );
}
