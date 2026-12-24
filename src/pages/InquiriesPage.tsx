import React, { useMemo, useState } from 'react';
import { Check, Inbox, Mail, Send, X } from 'lucide-react';
import { AuthGateCard } from '../components/AuthGateCard';
import { KitOnboardingCard } from '../components/KitOnboardingCard';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { InquiryStatus } from '../types/kredo';
import { formatPrice } from '../utils/kitExportLogic';

const STATUS_FILTERS: { id: 'all' | InquiryStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'reviewing', label: 'Reviewing' },
  { id: 'replied', label: 'Replied' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'declined', label: 'Declined' },
  { id: 'closed', label: 'Closed' },
];

export function InquiriesPage() {
  const { user, loading: authLoading } = useAuth();
  const { myKit, myKitLoading, myInquiries, myInquiriesLoading, updateInquiry } = useKitfolio();
  const { currency, navigate, pushToast } = useUi();

  const [filter, setFilter] = useState<'all' | InquiryStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return myInquiries;
    return myInquiries.filter((i) => i.status === filter);
  }, [myInquiries, filter]);

  if (authLoading || (user && (myKitLoading || myInquiriesLoading))) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 assay-card animate-pulse bg-[#F3EFEA]" />
        ))}
      </div>
    );
  }

  if (!user) return <AuthGateCard />;
  if (!myKit) return <KitOnboardingCard />;

  const handleStatusChange = async (inquiryId: string, status: InquiryStatus) => {
    setSavingId(inquiryId);
    try {
      await updateInquiry(inquiryId, { status });
      pushToast(`Inquiry marked as ${status}.`);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleSendReply = async (inquiryId: string, existingReply?: string) => {
    const replyText = (replyDrafts[inquiryId] ?? existingReply ?? '').trim();
    if (!replyText) {
      pushToast('Write a response before sending.', 'error');
      return;
    }
    setSavingId(inquiryId);
    try {
      await updateInquiry(inquiryId, { status: 'replied', creatorResponse: replyText });
      pushToast('Reply saved to inquiry thread.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save reply.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (inquiryId: string, existingNotes?: string) => {
    const nextNotes = noteDrafts[inquiryId];
    if (nextNotes === undefined || nextNotes === (existingNotes || '')) return;
    try {
      await updateInquiry(inquiryId, { internalNotes: nextNotes });
      pushToast('Internal note saved.', 'info');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save note.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Studio Nav */}
      <nav aria-label="Creator Studio sections" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => navigate('/integrations')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
        >
          Connect &amp; Bio-Code
        </button>
        <button
          type="button"
          onClick={() => navigate('/media-kit/edit')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
        >
          Profile &amp; Rates
        </button>
        <button
          type="button"
          onClick={() => navigate('/inquiries')}
          className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
        >
          Inquiries
        </button>
      </nav>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
            Direct Brand Pipeline · 0% Commission
          </p>
          <h1 className="font-serif text-[36px] text-[#111214]">Brand Inquiries</h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setFilter(s.id)}
              className={`min-h-[38px] px-3 rounded-[8px] font-mono text-[11px] cursor-pointer transition-colors ${
                filter === s.id
                  ? 'bg-[#111214] text-[#FAF8F5]'
                  : 'bg-[#FFFFFF] border border-[#E6E2D8] text-[#5C5E63] hover:text-[#111214]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="assay-card p-10 text-center space-y-3">
          <Inbox className="w-8 h-8 text-[#686A70] mx-auto" />
          <h2 className="font-serif text-[26px] text-[#111214]">No inquiries in this view</h2>
          <p className="font-body text-[14px] text-[#5C5E63] max-w-md mx-auto">
            Share your public kit link <span className="font-mono">/kit/{myKit.slug}</span> with
            brand partners to receive structured campaign briefs here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => {
            const budgetLabel =
              inq.budgetInr > 0
                ? formatPrice(inq.budgetInr, inq.budgetUsd, currency)
                : inq.budgetRange || 'Custom Budget';

            return (
              <article key={inq.id} className="assay-card p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E6E2D8]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-[5px] font-mono text-[10px] uppercase font-semibold ${
                          inq.status === 'accepted' || inq.status === 'replied'
                            ? 'assay-stamp'
                            : inq.status === 'declined'
                            ? 'bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318]'
                            : 'bg-[#F3EFEA] border border-[#E6E2D8] text-[#5C5E63]'
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="font-mono text-[11px] text-[#686A70]">{inq.createdAt}</span>
                    </div>
                    <h2 className="font-serif text-[26px] text-[#111214]">{inq.brandName}</h2>
                    <p className="font-mono text-[12px] text-[#5C5E63] inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      {inq.contactEmail}
                    </p>
                  </div>

                  <div className="assay-inset px-4 py-2.5 text-left sm:text-right">
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70]">
                      {inq.packageTitle}
                    </p>
                    <p className="font-mono text-[18px] font-bold text-[#111214] mt-0.5">
                      {budgetLabel}
                    </p>
                    {inq.timeline && (
                      <p className="font-mono text-[10px] text-[#686A70]">{inq.timeline}</p>
                    )}
                  </div>
                </div>

                <p className="font-body text-[14px] text-[#111214] leading-relaxed whitespace-pre-line">
                  {inq.notes}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                      Creator Response Note
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[inq.id] ?? inq.creatorResponse ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                        }
                        placeholder="Log reply / counter-rate sent to brand..."
                        className="flex-1 min-h-[42px] px-3 assay-input font-body text-[13px]"
                      />
                      <button
                        type="button"
                        disabled={savingId === inq.id}
                        onClick={() => handleSendReply(inq.id, inq.creatorResponse)}
                        className="min-h-[42px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Reply
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                      Private Internal Notes (Auto-saved on blur)
                    </label>
                    <input
                      type="text"
                      value={noteDrafts[inq.id] ?? inq.internalNotes ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      onBlur={() => handleSaveNotes(inq.id, inq.internalNotes)}
                      placeholder="Contract terms, GST invoice reminder..."
                      className="w-full min-h-[42px] px-3 assay-input font-body text-[13px]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E6E2D8]">
                  <button
                    type="button"
                    disabled={savingId === inq.id}
                    onClick={() => handleStatusChange(inq.id, 'reviewing')}
                    className="min-h-[38px] px-3 rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:bg-[#F3EFEA] font-mono text-[11px] text-[#111214] cursor-pointer"
                  >
                    Mark Reviewing
                  </button>
                  <button
                    type="button"
                    disabled={savingId === inq.id}
                    onClick={() => handleStatusChange(inq.id, 'accepted')}
                    className="min-h-[38px] px-3 rounded-[8px] assay-stamp font-mono text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={savingId === inq.id}
                    onClick={() => handleStatusChange(inq.id, 'declined')}
                    className="min-h-[38px] px-3 rounded-[8px] bg-[#FEF3F2] border border-[#FECDCA] font-mono text-[11px] text-[#B42318] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={savingId === inq.id}
                    onClick={() => handleStatusChange(inq.id, 'closed')}
                    className="min-h-[38px] px-3 rounded-[8px] bg-[#F3EFEA] border border-[#E6E2D8] font-mono text-[11px] text-[#5C5E63] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
