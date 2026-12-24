import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { KredoHallmark } from './KredoLogo';

const SUGGESTED_NICHES = ['Tech', 'Finance', 'Lifestyle', 'Design', 'Gaming', 'Fitness'];

export function KitOnboardingCard() {
  const { user } = useAuth();
  const { createMyKit } = useKitfolio();
  const { pushToast, navigate } = useUi();

  const defaultName = user?.displayName || user?.email?.split('@')[0] || '';
  const defaultHandle = defaultName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 30);

  const [name, setName] = useState(defaultName);
  const [handle, setHandle] = useState(defaultHandle);
  const [location, setLocation] = useState('');
  const [nichesText, setNichesText] = useState('Tech, Design');
  const [bio, setBio] = useState('');
  const [youtubeHandle, setYoutubeHandle] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [discordServer, setDiscordServer] = useState('');
  const [startingInr, setStartingInr] = useState('25000');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const addSuggestedNiche = (niche: string) => {
    const existing = nichesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!existing.some((x) => x.toLowerCase() === niche.toLowerCase())) {
      setNichesText([...existing, niche].slice(0, 6).join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !handle.trim()) {
      setErrorMsg('Display name and @handle are required to claim your media kit URL.');
      return;
    }

    const parsedNiches = nichesText
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const created = await createMyKit({
        name: name.trim(),
        handle: handle.trim(),
        location: location.trim(),
        niches: parsedNiches.length > 0 ? parsedNiches : ['Creator'],
        bio: bio.trim(),
        youtubeHandle: youtubeHandle.trim(),
        instagramHandle: instagramHandle.trim(),
        discordServer: discordServer.trim(),
        startingInr: Number(startingInr) || 25000,
      });

      if (created) {
        pushToast('Media kit initialized! Verify a channel next to unlock your Assay badge.');
        navigate('/integrations');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create your media kit.';
      setErrorMsg(message);
      pushToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
      <div className="assay-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6E2D8]">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0E6B4B] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              60-Second Assay Setup
            </span>
            <h1 className="mt-1 font-serif text-[36px] leading-[1.06] text-[#111214]">
              Claim your verified media kit
            </h1>
            <p className="mt-1 font-body text-[14px] text-[#5C5E63]">
              Set your public handle and starting rate card. Channel metrics remain strictly locked
              until Bio-Code verified.
            </p>
          </div>
          <KredoHallmark size={60} verified={false} />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 font-body text-[13px] text-[#B42318]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Creator Name *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya Menon"
                className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Public @Handle / Slug *
              </span>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="e.g. riyamenon"
                className="w-full min-h-[44px] px-3.5 assay-input font-mono text-[13px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                City &amp; Country
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru, India"
                className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Starting Package Rate (INR ₹)
              </span>
              <input
                type="number"
                min={1000}
                step={500}
                value={startingInr}
                onChange={(e) => setStartingInr(e.target.value)}
                className="w-full min-h-[44px] px-3.5 assay-input font-mono text-[13px]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                Content Niches (Comma Separated)
              </span>
              <input
                type="text"
                value={nichesText}
                onChange={(e) => setNichesText(e.target.value)}
                placeholder="Tech, Filmmaking, Desk Setups"
                className="w-full min-h-[44px] px-3.5 assay-input font-body text-[14px]"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_NICHES.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => addSuggestedNiche(n)}
                  className="px-2.5 py-1 rounded-[6px] bg-[#F3EFEA] hover:bg-[#E6E2D8] border border-[#E6E2D8] font-mono text-[10px] text-[#5C5E63] cursor-pointer"
                >
                  + {n}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
              Editorial Bio
            </span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Concise summary of your audience, format, and ideal brand partnerships..."
              className="w-full p-3.5 assay-input font-body text-[14px]"
            />
          </label>

          <div className="assay-inset p-4 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
              Optional Channel Handles (Verify Ownership Next)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={youtubeHandle}
                onChange={(e) => setYoutubeHandle(e.target.value)}
                placeholder="YouTube @handle"
                className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-mono text-[12px]"
              />
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="Instagram @handle"
                className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-mono text-[12px]"
              />
              <input
                type="text"
                value={discordServer}
                onChange={(e) => setDiscordServer(e.target.value)}
                placeholder="Discord invite code"
                className="min-h-[42px] px-3 assay-input bg-[#FFFFFF] font-mono text-[12px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-6 rounded-[12px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Initializing Kit...' : 'Initialize Media Kit'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
