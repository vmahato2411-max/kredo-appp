import React from 'react';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';

export function RefundPolicyPage() {
  return (
    <LegalPageShell
      eyebrow="Refund &amp; Cancellation Policy"
      title="Subscriptions, Cancellations &amp; Refunds"
      subtitle="Clear SaaS billing terms for Indian &amp; international creators using Kredo paid tiers."
    >
      <section className="assay-card p-6 sm:p-8 space-y-4 font-body text-[14px] text-[#5C5E63] leading-relaxed">
        <h2 className="font-serif text-[28px] text-[#111214]">1. Direct Brand Deals</h2>
        <p>
          Kredo is a discovery and verification platform and does not act as an escrow agent or
          payment intermediary between creators and brands. Kredo charges 0% commission on direct
          collaborations.
        </p>

        <h2 className="font-serif text-[28px] text-[#111214] pt-2">2. Paid SaaS Subscriptions</h2>
        <p>
          You may cancel any paid Kredo Studio subscription at any time prior to the next renewal
          date; cancellation stops future renewals immediately while retaining access until the end
          of the active billing period.
        </p>

        <h2 className="font-serif text-[28px] text-[#111214] pt-2">3. Refund Eligibility &amp; Timeline</h2>
        <p>
          Duplicate charges, accidental renewals requested within 7 days of billing, or verified
          platform billing errors are eligible for a full refund to the original payment method
          within <strong className="text-[#111214]">{LEGAL_CONFIG.refundTimeline}</strong>.
        </p>
        <p className="font-mono text-[12px] text-[#111214]">
          Request refunds via {LEGAL_CONFIG.supportEmail} ({LEGAL_CONFIG.workingHours}).
        </p>
      </section>
    </LegalPageShell>
  );
}
