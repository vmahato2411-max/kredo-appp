import React from 'react';
import { ArrowRight, Compass, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import { GoogleMarkSvg } from './AssaySeal';
import { KredoLogo } from './KredoLogo';

interface AuthGateCardProps {
  title?: string;
  description?: string;
}

export function AuthGateCard({
  title = 'Creator Studio Access',
  description = 'Sign in with Google or email to verify your channel ownership, edit rates, and manage brand inquiries.',
}: AuthGateCardProps) {
  const { signInWithGoogle, isGoogleLoading, authError } = useAuth();
  const { navigate, pushToast } = useUi();

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to sign in with Google.', 'error');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-14 sm:py-20">
      <div className="assay-card p-6 sm:p-8 space-y-6">
        <div className="space-y-4">
          <div className="flex justify-center pt-1">
            <KredoLogo variant="stacked" size="lg" showTagline onClick={() => navigate('/')} />
          </div>
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] assay-inset font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5E63]">
              <Lock className="w-3 h-3 text-[#0E6B4B]" />
              Protected Workspace
            </span>
            <h1 className="font-serif text-[34px] leading-[1.08] text-[#111214]">{title}</h1>
            <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">{description}</p>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 font-body text-[13px] text-[#B42318]"
          >
            {authError}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={isGoogleLoading}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[46px] px-4 rounded-[12px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] hover:bg-[#FAF8F5] text-[#111214] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <GoogleMarkSvg size={18} />
            {isGoogleLoading ? 'Connecting with Google...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full min-h-[46px] px-4 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Sign in with Email &amp; Password
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-4 border-t border-[#E6E2D8] flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[11px] text-[#686A70]">
            Want to inspect a live creator report first?
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/kit/demo')}
              className="font-body text-[13px] font-semibold text-[#0E6B4B] hover:underline cursor-pointer"
            >
              Sample Kit
            </button>
            <button
              type="button"
              onClick={() => navigate('/discover')}
              className="inline-flex items-center gap-1 font-body text-[13px] font-semibold text-[#111214] hover:underline cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Browse Talent
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
