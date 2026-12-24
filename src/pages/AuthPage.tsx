import React, { useEffect, useState } from 'react';
import { ArrowRight, KeyRound, Lock, Mail, UserCheck } from 'lucide-react';
import { GoogleMarkSvg } from '../components/AssaySeal';
import { KredoLogo } from '../components/KredoLogo';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import { CONSENT_CHECKBOX_LABEL } from '../utils/cookieConsent';

export function AuthPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const {
    user,
    isGoogleLoading,
    authError,
    pendingConflict,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resolveAccountConflict,
    clearPendingConflict,
    sendPasswordReset,
    clearAuthError,
  } = useAuth();
  const { navigate, pushToast } = useUi();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [conflictPassword, setConflictPassword] = useState('');
  const [signupConsent, setSignupConsent] = useState(false);
  const [localError, setLocalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setLocalError('');
    clearAuthError();
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleGoogle = async () => {
    setLocalError('');
    if (mode === 'signup' && !signupConsent) {
      const msg = 'Please agree to the Privacy Policy and Terms before creating an account.';
      setLocalError(msg);
      pushToast(msg, 'error');
      return;
    }
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setLocalError(msg);
      pushToast(msg, 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    clearAuthError();

    if (mode === 'reset') {
      if (!email.trim()) {
        setLocalError('Enter your account email to receive a password reset link.');
        return;
      }
      setSubmitting(true);
      try {
        await sendPasswordReset(email.trim());
        pushToast('Password reset email dispatched. Check your inbox.');
        setMode('signin');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
        setLocalError(msg);
        pushToast(msg, 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup' && !signupConsent) {
      const msg = 'Please accept the Privacy Policy and Terms & Conditions to sign up.';
      setLocalError(msg);
      pushToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(email.trim(), password, displayName.trim());
        pushToast('Account created! Welcome to Kredo.');
      } else {
        await signInWithEmail(email.trim(), password);
        pushToast('Signed in to Creator Studio.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setLocalError(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setSubmitting(true);
    try {
      await resolveAccountConflict(conflictPassword);
      pushToast('Google sign-in linked to your existing Kredo account.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify password.';
      setLocalError(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="assay-card p-6 sm:p-8 space-y-6">
        <div className="space-y-4">
          <div className="flex justify-center pt-1">
            <KredoLogo variant="stacked" size="lg" showTagline onClick={() => navigate('/')} />
          </div>
          <div className="text-center space-y-1.5">
            <h1 className="font-serif text-[34px] leading-[1.06] text-[#111214]">
              {mode === 'signup'
                ? 'Create your creator account'
                : mode === 'reset'
                ? 'Reset password'
                : 'Sign in to Kredo'}
            </h1>
            <p className="font-body text-[13px] text-[#5C5E63]">
              {mode === 'signup'
                ? 'Claim your handle, verify channel ownership, and publish a live media kit.'
                : mode === 'reset'
                ? 'We will email a secure reset link to your registered address.'
                : 'Access your Studio, Bio-Code verification, and brand inquiries.'}
            </p>
          </div>
        </div>

        {displayError && (
          <div
            role="alert"
            className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 font-body text-[13px] text-[#B42318]"
          >
            {displayError}
          </div>
        )}

        {pendingConflict ? (
          <form onSubmit={handleResolveConflict} className="assay-inset p-4 space-y-3">
            <div className="flex items-center gap-2 text-[#0E6B4B] font-mono text-[11px] font-semibold">
              <UserCheck className="w-4 h-4" />
              LINK GOOGLE TO {pendingConflict.email}
            </div>
            <p className="font-body text-[13px] text-[#5C5E63]">
              Enter your existing Kredo password to safely link Google authentication.
            </p>
            <input
              type="password"
              required
              value={conflictPassword}
              onChange={(e) => setConflictPassword(e.target.value)}
              placeholder="Existing account password"
              className="w-full min-h-[44px] px-3.5 assay-input bg-[#FFFFFF] font-body text-[14px]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 min-h-[44px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
              >
                {submitting ? 'Linking...' : 'Confirm & Link'}
              </button>
              <button
                type="button"
                onClick={clearPendingConflict}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#D4CEC2] bg-[#FFFFFF] text-[#5C5E63] font-body text-[13px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  disabled={isGoogleLoading}
                  onClick={handleGoogle}
                  className="w-full min-h-[46px] px-4 rounded-[12px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] hover:bg-[#FAF8F5] text-[#111214] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <GoogleMarkSvg size={18} />
                  {isGoogleLoading ? 'Connecting with Google...' : 'Continue with Google'}
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex-1 border-t border-[#E6E2D8]" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70] whitespace-nowrap">
                    or email
                  </span>
                  <div className="flex-1 border-t border-[#E6E2D8]" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Full Name
                  </span>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Riya Menon"
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                  Email Address
                </span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#686A70] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 assay-input font-body text-[14px]"
                  />
                </div>
              </label>

              {mode !== 'reset' && (
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                    Password
                  </span>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#686A70] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-h-[44px] pl-10 pr-3.5 assay-input font-body text-[14px]"
                    />
                  </div>
                </label>
              )}

              {mode === 'signup' && (
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={signupConsent}
                    onChange={(e) => setSignupConsent(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#0E6B4B] cursor-pointer shrink-0"
                  />
                  <span className="font-body text-[12px] text-[#5C5E63] leading-relaxed">
                    {CONSENT_CHECKBOX_LABEL}{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/privacy')}
                      className="underline text-[#111214] cursor-pointer"
                    >
                      Privacy Policy
                    </button>{' '}
                    &amp;{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/terms')}
                      className="underline text-[#111214] cursor-pointer"
                    >
                      Terms
                    </button>
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-4 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signup'
                  ? 'Create Free Account'
                  : mode === 'reset'
                  ? 'Send Reset Email'
                  : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-[#E6E2D8] flex flex-wrap items-center justify-between gap-2 text-[13px] font-body">
              {mode === 'signin' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthError();
                      setLocalError('');
                      setMode('reset');
                    }}
                    className="inline-flex items-center gap-1 text-[#5C5E63] hover:text-[#111214] cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthError();
                      setLocalError('');
                      setMode('signup');
                    }}
                    className="font-semibold text-[#111214] hover:underline cursor-pointer"
                  >
                    Create account →
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setLocalError('');
                    setMode('signin');
                  }}
                  className="font-semibold text-[#111214] hover:underline cursor-pointer"
                >
                  ← Back to sign in
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
