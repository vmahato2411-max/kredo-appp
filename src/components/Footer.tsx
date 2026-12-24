import React from 'react';
import { LEGAL_CONFIG } from '../config/legalConfig';
import { useUi } from '../context/UiContext';
import { KredoLogo } from './KredoLogo';

export function Footer() {
  const { navigate, openCookieSettings } = useUi();

  return (
    <footer className="no-print border-t border-[#E6E2D8] bg-[#FFFFFF] text-[#111214]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E6E2D8]">
          <div className="md:col-span-5 space-y-3">
            <KredoLogo variant="horizontal" size="sm" onClick={() => navigate('/')} />
            <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed max-w-sm">
              Verified creator media kits and brand discovery built on cryptographic Bio-Code
              ownership checks and read-only platform telemetry.
            </p>
            <div className="pt-2 space-y-1 font-mono text-[11px] text-[#686A70]">
              <p>{LEGAL_CONFIG.legalEntityName}</p>
              <p>{LEGAL_CONFIG.registeredAddress}</p>
              <p>
                Support: {LEGAL_CONFIG.supportEmail}
              </p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70] font-semibold">
              Platform
            </p>
            <ul className="space-y-2 font-body text-[13px] text-[#5C5E63]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/discover')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Discover Talent
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/kit/demo')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Sample Verified Kit
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Pricing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  About Kredo
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Contact &amp; Support
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70] font-semibold">
              Legal &amp; Compliance (India DPDP &amp; IT Rules)
            </p>
            <ul className="space-y-2 font-body text-[13px] text-[#5C5E63]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Privacy Policy &amp; DPDP Notice
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/terms')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/refund-policy')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Refund &amp; Cancellation Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy#grievance')}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Grievance Officer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:text-[#111214] transition-colors cursor-pointer"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[11px] text-[#686A70]">
          <span>
            © {new Date().getFullYear()} {LEGAL_CONFIG.brandName} · Policy effective{' '}
            {LEGAL_CONFIG.policyEffectiveDate}
          </span>
          <span>0% commission on direct creator–brand collaborations</span>
        </div>
      </div>
    </footer>
  );
}
