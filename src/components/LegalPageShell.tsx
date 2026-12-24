import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useUi } from '../context/UiContext';
import { LEGAL_CONFIG } from '../config/legalConfig';

interface LegalPageShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const LEGAL_TABS = [
  { label: 'About', path: '/about' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Privacy (DPDP)', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
  { label: 'Refunds', path: '/refund-policy' },
  { label: 'Contact', path: '/contact' },
];

export function LegalPageShell({ eyebrow, title, subtitle, children }: LegalPageShellProps) {
  const { pathname, navigate } = useUi();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5E63] hover:text-[#111214] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Kredo
        </button>

        <div className="flex flex-wrap gap-1.5">
          {LEGAL_TABS.map((tab) => {
            const active = pathname === tab.path;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`min-h-[38px] px-3 rounded-[8px] font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111214] text-[#FAF8F5]'
                    : 'bg-[#FFFFFF] border border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <header className="assay-card p-6 sm:p-8 space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0E6B4B] font-semibold">
            {eyebrow} · Effective {LEGAL_CONFIG.policyEffectiveDate}
          </p>
          <h1 className="font-serif text-[38px] sm:text-[46px] leading-[1.05] text-[#111214]">
            {title}
          </h1>
          <p className="font-body text-[15px] text-[#5C5E63] leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        </header>
      </div>

      <div className="space-y-6">{children}</div>
    </div>
  );
}
