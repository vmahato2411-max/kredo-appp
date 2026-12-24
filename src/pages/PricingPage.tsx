import React from 'react';
import { Check } from 'lucide-react';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import { formatPrice } from '../utils/kitExportLogic';

export function PricingPage() {
  const { user } = useAuth();
  const { currency, setCurrency, navigate } = useUi();

  const plans = [
    {
      name: 'Creator Free',
      priceInr: 0,
      priceUsd: 0,
      badge: 'AVAILABLE NOW',
      features: [
        'Live public media kit URL (/kit/handle)',
        'KR- Bio-Code channel verification (YT, IG, Discord)',
        'Editorial 1-page PDF, QR Code & 9:16 Story Card',
        'Direct brand inquiries inbox (0% commission)',
      ],
    },
    {
      name: 'Creator Studio Pro',
      priceInr: 499,
      priceUsd: 9,
      badge: '0% COMMISSION',
      features: [
        'Priority listing in Discover Talent directory',
        'Custom domain mapping & verified campaign analytics',
        'Unlimited case study uploads & rate card templates',
        'GST invoice export helper for Indian brand deals',
      ],
    },
  ];

  return (
    <LegalPageShell
      eyebrow="Transparent Pricing"
      title="Simple SaaS Pricing. Zero Deal Commission."
      subtitle={LEGAL_CONFIG.gstDisclosure}
    >
      <div className="flex justify-end">
        <div className="inline-flex rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] p-1 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setCurrency('INR')}
            className={`min-h-[36px] px-3 rounded-[7px] cursor-pointer ${
              currency === 'INR' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
            }`}
          >
            INR ₹
          </button>
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`min-h-[36px] px-3 rounded-[7px] cursor-pointer ${
              currency === 'USD' ? 'bg-[#111214] text-[#FAF8F5]' : 'text-[#5C5E63]'
            }`}
          >
            USD $
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <article key={plan.name} className="assay-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-[30px] text-[#111214]">{plan.name}</h2>
                <span className="px-2.5 py-1 rounded-[6px] assay-stamp font-mono text-[10px] font-semibold">
                  {plan.badge}
                </span>
              </div>
              <p className="font-mono text-[32px] font-bold text-[#111214]">
                {plan.priceInr === 0
                  ? formatPrice(0, 0, currency)
                  : `${formatPrice(plan.priceInr, plan.priceUsd, currency)} / mo`}
              </p>
              <ul className="space-y-2.5 pt-2">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 font-body text-[14px] text-[#5C5E63]">
                    <Check className="w-4 h-4 text-[#0E6B4B] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate(user ? '/dashboard' : '/signup')}
              className="w-full min-h-[46px] rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold cursor-pointer"
            >
              {user ? 'Open Studio' : 'Get Started Free'}
            </button>
          </article>
        ))}
      </div>
    </LegalPageShell>
  );
}
