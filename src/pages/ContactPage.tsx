import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { LegalPageShell } from '../components/LegalPageShell';
import { LEGAL_CONFIG } from '../config/legalConfig';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import { removeUndefinedRecursively } from '../lib/cleanPayload';
import { db } from '../lib/firebase';
import { CONSENT_CHECKBOX_LABEL, trackConsentedUsageMetric } from '../utils/cookieConsent';

export function ContactPage() {
  const { user } = useAuth();
  const { pushToast } = useUi();

  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('Support & Verification');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !message.trim()) {
      setErrorMsg('Please enter your email address and message.');
      return;
    }
    if (!consent) {
      setErrorMsg('Please confirm the Privacy Policy & Terms consent checkbox.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(
        collection(db, 'feedback'),
        removeUndefinedRecursively({
          uid: user?.uid || null,
          name: name.trim().slice(0, 100),
          email: email.trim().slice(0, 256),
          topic,
          message: message.trim().slice(0, 3000),
          createdAt: new Date().toISOString(),
        })
      );
      trackConsentedUsageMetric('contact_support_submitted');
      setSent(true);
      pushToast('Support request logged.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send support message.';
      setErrorMsg(msg);
      pushToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LegalPageShell
      eyebrow="Contact & Support"
      title="Reach Kredo Support"
      subtitle="Need help with Bio-Code verification, billing, or a DPDP data request? Reach our team directly."
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 assay-card p-6 space-y-4">
          <h2 className="font-serif text-[26px] text-[#111214]">Direct Channels</h2>
          <div className="space-y-3 font-body text-[13px] text-[#5C5E63]">
            <div className="assay-inset p-3.5 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#0E6B4B] mt-0.5 shrink-0" />
              <div>
                <p className="font-mono text-[10px] uppercase text-[#686A70]">Support Email</p>
                <p className="font-mono text-[12px] text-[#111214]">{LEGAL_CONFIG.supportEmail}</p>
              </div>
            </div>
            <div className="assay-inset p-3.5 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0E6B4B] mt-0.5 shrink-0" />
              <div>
                <p className="font-mono text-[10px] uppercase text-[#686A70]">Registered Office</p>
                <p className="text-[12px] text-[#111214]">{LEGAL_CONFIG.registeredAddress}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 assay-card p-6 sm:p-8">
          {sent ? (
            <div className="assay-inset p-6 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#0E6B4B] mx-auto" />
              <h3 className="font-serif text-[26px] text-[#111214]">Message Received</h3>
              <p className="font-body text-[14px] text-[#5C5E63]">
                Our support desk responds within {LEGAL_CONFIG.grievanceOfficer.acknowledgementSla}.
              </p>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase text-[#686A70]">Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[10px] uppercase text-[#686A70]">Email *</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase text-[#686A70]">Topic</span>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
                >
                  <option>Support &amp; Verification</option>
                  <option>Billing &amp; Refund Request</option>
                  <option>DPDP Data Access / Erasure</option>
                  <option>Brand Partnerships</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[10px] uppercase text-[#686A70]">Message *</span>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3.5 assay-input font-body text-[14px]"
                />
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0E6B4B] cursor-pointer shrink-0"
                />
                <span className="font-body text-[12px] text-[#5C5E63]">
                  {CONSENT_CHECKBOX_LABEL}
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </LegalPageShell>
  );
}
