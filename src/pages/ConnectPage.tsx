import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import { ApiKeyGuideModal } from '../components/ApiKeyGuideModal';
import { InlineApiKeyWalkthrough } from '../components/InlineApiKeyWalkthrough';
import { KredoHallmark } from '../components/KredoLogo';
import { AuthGateCard } from '../components/AuthGateCard';
import { EngagementMethodologyTooltip } from '../components/EngagementMethodologyTooltip';
import { KitOnboardingCard } from '../components/KitOnboardingCard';
import { PlatformIcon } from '../components/KredoBrand';
import type { ApiKeyGuideTab } from '../data/apiKeyGuides';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import {
  extractYouTubeLookup,
  generate8CharBioCode,
  normalizeDiscordInviteCode,
  normalizePlatformSlug,
  persistVerifiedHandleLock,
  verifyDiscordInviteWithBioCode,
  verifyInstagramHandleWithBioCode,
  verifyYouTubeHandleWithBioCode,
} from '../lib/bioCodeVerification';
import { formatSocialChannelUrl } from '../lib/readinessScore';
import { PlatformConnection } from '../types/kredo';
import {
  getCustomApiKeyStorageKey,
  validateRequiredVerificationApiKey,
} from '../utils/kredoUiState';

const HANDLE_SWAP_WARNING = 'Handle changed — re-verify ownership to sync and unlock badge';

export function ConnectPage() {
  const { user, loading: authLoading } = useAuth();
  const { myKit, myKitLoading, savePlatformChanges } = useKitfolio();
  const { navigate, pushToast } = useUi();

  const [channels, setChannels] = useState<PlatformConnection[]>([]);
  const draftChannelsRef = useRef<PlatformConnection[]>([]);
  const dirtyChannelIdsRef = useRef<Set<string>>(new Set());
  const myKitRef = useRef(myKit);
  myKitRef.current = myKit;
  const userUidRef = useRef<string | null>(user?.uid ?? null);
  userUidRef.current = user?.uid ?? null;
  const pointerActionChannelRef = useRef<string | null>(null);
  const saveDebounceTimerRef = useRef<number | null>(null);

  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [handleSaveStateById, setHandleSaveStateById] = useState<
    Record<string, 'saving' | 'saved'>
  >({});
  const [statusById, setStatusById] = useState<Record<string, { tone: 'success' | 'warn' | 'error'; text: string }>>({});
  const [ytApiKey, setYtApiKey] = useState('');
  const [igApiKey, setIgApiKey] = useState('');
  const [showYtKey, setShowYtKey] = useState(false);
  const [showIgKey, setShowIgKey] = useState(false);
  const [guideModalState, setGuideModalState] = useState<{
    tab: ApiKeyGuideTab;
    stepIndex: number;
  } | null>(null);
  const [inlineGuideTab, setInlineGuideTab] = useState<ApiKeyGuideTab>('youtube');
  const [inlineGuideManualOpen, setInlineGuideManualOpen] = useState<boolean | null>(null);
  const ytKeyInputRef = useRef<HTMLInputElement | null>(null);
  const igKeyInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }
    dirtyChannelIdsRef.current.clear();
    draftChannelsRef.current = [];
    setHandleSaveStateById({});
    setStatusById({});

    if (!user?.uid) {
      setChannels([]);
      setYtApiKey('');
      setIgApiKey('');
      setGuideModalState(null);
      setInlineGuideManualOpen(null);
      return;
    }
    try {
      setYtApiKey(window.localStorage.getItem(getCustomApiKeyStorageKey('youtube', user.uid)) || '');
      setIgApiKey(window.localStorage.getItem(getCustomApiKeyStorageKey('instagram', user.uid)) || '');
    } catch {
      // ignore
    }
  }, [user?.uid]);

  useEffect(() => {
    return () => {
      if (saveDebounceTimerRef.current !== null) {
        window.clearTimeout(saveDebounceTimerRef.current);
        saveDebounceTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!myKit) return;
    setChannels((prev) => {
      const next = myKit.channels.map((remoteCh) => {
        if (dirtyChannelIdsRef.current.has(remoteCh.id)) {
          const localDraft = draftChannelsRef.current.find((d) => d.id === remoteCh.id);
          if (localDraft) return localDraft;
        }
        return remoteCh;
      });
      draftChannelsRef.current = next;
      if (prev.length === 0) return next;
      return next;
    });
  }, [myKit]);

  if (authLoading || (user && myKitLoading)) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <div className="h-28 assay-card animate-pulse bg-[#F3EFEA]" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 assay-card animate-pulse bg-[#F3EFEA]" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) return <AuthGateCard />;
  if (!myKit) return <KitOnboardingCard />;

  const activeBioCode = generate8CharBioCode(user.uid, myKit.slug);
  const verifiedCount = channels.filter((c) => c.verified).length;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeBioCode);
      pushToast(`Copied ${activeBioCode} to clipboard.`);
    } catch {
      pushToast(activeBioCode, 'info');
    }
  };

  const focusApiKeyField = (platform: 'youtube' | 'instagram') => {
    setInlineGuideTab(platform);
    const target = platform === 'youtube' ? ytKeyInputRef.current : igKeyInputRef.current;
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => target.focus(), 120);
  };

  const openGuideModal = (tab: ApiKeyGuideTab, stepIndex = 0) => {
    setInlineGuideTab(tab);
    setGuideModalState({ tab, stepIndex });
  };

  const hasBothKeysEntered = Boolean(ytApiKey.trim() && igApiKey.trim());
  const isInlineGuideOpen =
    inlineGuideManualOpen !== null ? inlineGuideManualOpen : !hasBothKeysEntered;

  const flushChannelHandleSave = async (targetChannelId?: string): Promise<void> => {
    const currentKit = myKitRef.current;
    if (!userUidRef.current || !currentKit) return;

    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }

    const remoteById = new Map(currentKit.channels.map((c) => [c.id, c]));
    const changedIds: string[] = [];

    const nextChannels = draftChannelsRef.current.map((ch) => {
      if (targetChannelId && ch.id !== targetChannelId) {
        return remoteById.get(ch.id) ?? ch;
      }
      const trimmedHandle = ch.handle.trim();
      const nextUrl = trimmedHandle ? formatSocialChannelUrl(ch.platform, trimmedHandle) : '';
      const remote = remoteById.get(ch.id);

      const handleChanged =
        !remote ||
        remote.handle.trim() !== trimmedHandle ||
        Boolean(remote.verified) !== Boolean(ch.verified);

      if (!handleChanged && !dirtyChannelIdsRef.current.has(ch.id)) {
        return ch;
      }

      if (handleChanged) {
        changedIds.push(ch.id);
      } else {
        dirtyChannelIdsRef.current.delete(ch.id);
      }

      return {
        ...ch,
        handle: trimmedHandle,
        channelUrl: nextUrl,
      };
    });

    if (changedIds.length === 0) return;

    setHandleSaveStateById((prev) => {
      const next = { ...prev };
      for (const id of changedIds) next[id] = 'saving';
      return next;
    });

    try {
      await savePlatformChanges({
        channels: nextChannels,
        bioCode: activeBioCode,
      });
      for (const id of changedIds) {
        dirtyChannelIdsRef.current.delete(id);
      }
      draftChannelsRef.current = nextChannels;
      setChannels(nextChannels);
      setHandleSaveStateById((prev) => {
        const next = { ...prev };
        for (const id of changedIds) next[id] = 'saved';
        return next;
      });
    } catch (err) {
      setHandleSaveStateById((prev) => {
        const next = { ...prev };
        for (const id of changedIds) delete next[id];
        return next;
      });
      pushToast(
        err instanceof Error ? err.message : 'Unable to save channel handle.',
        'error'
      );
    }
  };

  const handleSaveRequiredKeys = async () => {
    const cleanYt = ytApiKey.trim();
    const cleanIg = igApiKey.trim();
    if (!cleanYt && !cleanIg) {
      pushToast('Please enter your YouTube Data API v3 key or Instagram RapidAPI key.', 'error');
      focusApiKeyField('youtube');
      return;
    }

    try {
      const ytStorageKey = getCustomApiKeyStorageKey('youtube', user.uid);
      const igStorageKey = getCustomApiKeyStorageKey('instagram', user.uid);
      if (cleanYt) {
        window.localStorage.setItem(ytStorageKey, cleanYt);
      } else {
        window.localStorage.removeItem(ytStorageKey);
      }
      if (cleanIg) {
        window.localStorage.setItem(igStorageKey, cleanIg);
      } else {
        window.localStorage.removeItem(igStorageKey);
      }
      if (dirtyChannelIdsRef.current.size > 0) {
        await flushChannelHandleSave();
      }
      pushToast('Required verification API keys saved to this browser.');
    } catch {
      pushToast('Unable to save API keys to browser storage.', 'error');
    }
  };

  const handleClearSavedKeys = () => {
    setYtApiKey('');
    setIgApiKey('');
    try {
      window.localStorage.removeItem(getCustomApiKeyStorageKey('youtube', user.uid));
      window.localStorage.removeItem(getCustomApiKeyStorageKey('instagram', user.uid));
      pushToast('Saved verification API keys cleared.', 'info');
    } catch {
      pushToast('Unable to clear saved API keys.', 'error');
    }
  };

  const handleChannelInputChange = (channelId: string, rawValue: string) => {
    dirtyChannelIdsRef.current.add(channelId);
    setHandleSaveStateById((prev) => {
      if (!(channelId in prev)) return prev;
      const copy = { ...prev };
      delete copy[channelId];
      return copy;
    });
    const updated = draftChannelsRef.current.map((ch) => {
      if (ch.id !== channelId) return ch;
      const isIg = ch.platform === 'instagram';
      const verifiedSource = ch.verifiedHandle || '';
      const nextLookup =
        ch.platform === 'discord'
          ? normalizeDiscordInviteCode(rawValue).toLowerCase()
          : ch.platform === 'youtube'
          ? extractYouTubeLookup(rawValue).lockKey
          : normalizePlatformSlug(rawValue);

      const changedVerifiedHandle =
        Boolean(verifiedSource) && nextLookup !== verifiedSource.toLowerCase();

      if (changedVerifiedHandle) {
        setStatusById((prev) => ({
          ...prev,
          [channelId]: { tone: 'warn', text: HANDLE_SWAP_WARNING },
        }));
        return {
          ...ch,
          handle: rawValue,
          channelUrl: rawValue.trim() ? formatSocialChannelUrl(ch.platform, rawValue) : '',
          verified: false,
          metric1Value: '0',
          metric2Value: isIg ? '—' : '0',
          engagementRate: null,
          postsSampled: undefined,
          activeRate: undefined,
          hiddenSubscriberCount: undefined,
          subscribers: undefined,
          ownershipStatus: 'unverified',
        };
      }

      return {
        ...ch,
        handle: rawValue,
        channelUrl: rawValue.trim() ? formatSocialChannelUrl(ch.platform, rawValue) : '',
      };
    });

    draftChannelsRef.current = updated;
    setChannels(updated);

    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
    }
    saveDebounceTimerRef.current = window.setTimeout(() => {
      saveDebounceTimerRef.current = null;
      void flushChannelHandleSave();
    }, 1100);
  };

  const handleVerify = async (channel: PlatformConnection) => {
    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }

    const draftChannel =
      draftChannelsRef.current.find((d) => d.id === channel.id) ?? channel;
    const liveInput = draftChannel.handle.trim();

    if (!liveInput) {
      setStatusById((prev) => ({
        ...prev,
        [channel.id]: {
          tone: 'error',
          text:
            channel.platform === 'discord'
              ? 'Enter your Discord invite code or URL first.'
              : `Enter your ${channel.name} @handle first.`,
        },
      }));
      pointerActionChannelRef.current = null;
      return;
    }

    const missingKeyError = validateRequiredVerificationApiKey(
      channel.platform,
      ytApiKey,
      igApiKey
    );
    if (missingKeyError) {
      if (dirtyChannelIdsRef.current.has(channel.id)) {
        await flushChannelHandleSave(channel.id);
      }
      setStatusById((prev) => ({
        ...prev,
        [channel.id]: { tone: 'error', text: missingKeyError },
      }));
      pushToast(missingKeyError, 'error');
      if (channel.platform === 'youtube' || channel.platform === 'instagram') {
        focusApiKeyField(channel.platform);
      }
      pointerActionChannelRef.current = null;
      return;
    }

    try {
      if (channel.platform === 'youtube' && ytApiKey.trim()) {
        window.localStorage.setItem(
          getCustomApiKeyStorageKey('youtube', user.uid),
          ytApiKey.trim()
        );
      } else if (channel.platform === 'instagram' && igApiKey.trim()) {
        window.localStorage.setItem(
          getCustomApiKeyStorageKey('instagram', user.uid),
          igApiKey.trim()
        );
      }
    } catch {
      // ignore storage errors
    }

    setVerifyingId(channel.id);
    setStatusById((prev) => {
      const copy = { ...prev };
      delete copy[channel.id];
      return copy;
    });

    const existingPlatform = {
      verificationVersion: channel.verificationVersion,
      verifiedUid: channel.verifiedUid,
      verifiedHandle: channel.verifiedHandle,
      isVerified: channel.verified,
      ownershipStatus: channel.ownershipStatus,
      verifiedAt: channel.verifiedAt,
    };

    try {
      const res =
        channel.platform === 'youtube'
          ? await verifyYouTubeHandleWithBioCode({
              handle: liveInput,
              expectedBioCode: activeBioCode,
              apiKey: ytApiKey.trim(),
              existingPlatform,
              uid: user.uid,
            })
          : channel.platform === 'instagram'
          ? await verifyInstagramHandleWithBioCode({
              handle: liveInput,
              expectedBioCode: activeBioCode,
              rapidApiKey: igApiKey.trim(),
              existingPlatform,
              uid: user.uid,
            })
          : await verifyDiscordInviteWithBioCode({
              inviteCodeOrUrl: normalizeDiscordInviteCode(liveInput),
              expectedBioCode: activeBioCode,
              existingPlatform,
              uid: user.uid,
            });

      if (!res.ok) {
        if (dirtyChannelIdsRef.current.has(channel.id)) {
          await flushChannelHandleSave(channel.id);
        }
        const errText = res.error || `Could not query ${channel.name} handle.`;
        setStatusById((prev) => ({
          ...prev,
          [channel.id]: { tone: 'error', text: errText },
        }));
        pushToast(errText, 'error');
        return;
      }

      const nextChannels = draftChannelsRef.current.map((ch) => {
        if (ch.id !== channel.id) return ch;
        const isIg = ch.platform === 'instagram';
        return {
          ...ch,
          handle: res.handle || liveInput,
          channelUrl: res.channelUrl || formatSocialChannelUrl(ch.platform, res.handle || liveInput),
          verified: res.verified,
          verifiedAt: res.verifiedAt || undefined,
          verifiedHandle: res.verifiedHandle || undefined,
          verifiedUid: res.verifiedUid || undefined,
          verificationVersion: res.verified ? 2 : undefined,
          verificationMethod: res.verificationMethod,
          ownershipStatus: res.ownershipStatus,
          lastSyncedAt: res.lastSyncedAt,
          channelTitle: res.channelTitle,
          videoCount: res.videoCount,
          serverName: res.serverName,
          guildDescription: res.guildDescription,
          serverIconUrl: res.serverIconUrl,
          totalMembers: res.totalMembers,
          onlineMembers: res.onlineMembers,
          subscribers: res.subscribers,
          hiddenSubscriberCount: res.hiddenSubscriberCount,
          engagementRate: res.engagementRate ?? null,
          postsSampled: res.postsSampled,
          engagementBasis: res.engagementBasis,
          engagementNote: res.engagementNote,
          activeRate: res.activeRate,
          metric1Value: res.verified ? res.followers || '0' : '0',
          metric2Value: !res.verified
            ? isIg
              ? '—'
              : '0'
            : isIg
            ? res.engagement || '—'
            : res.avgViews || res.reachOrViews || '0',
        };
      });

      dirtyChannelIdsRef.current.delete(channel.id);
      draftChannelsRef.current = nextChannels;
      setChannels(nextChannels);

      await savePlatformChanges({
        channels: nextChannels,
        bioCode: activeBioCode,
      });
      setHandleSaveStateById((prev) => ({ ...prev, [channel.id]: 'saved' }));

      if (res.verified) {
        const msg = res.alreadyLocked
          ? `Queried ${res.handle} — live telemetry refreshed under existing ownership lock.`
          : `Queried ${res.handle} — Bio-Code matched! Ownership verified and metrics synced.`;
        setStatusById((prev) => ({ ...prev, [channel.id]: { tone: 'success', text: msg } }));
        pushToast(`${channel.name} ownership verified!`);
      } else {
        const msg = `Queried ${res.handle} — public profile found, but ${activeBioCode} was not detected in bio/description yet.`;
        setStatusById((prev) => ({ ...prev, [channel.id]: { tone: 'warn', text: msg } }));
        pushToast(`Add ${activeBioCode} to ${res.handle}'s bio and click Verify again.`, 'info');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification request failed.';
      setStatusById((prev) => ({ ...prev, [channel.id]: { tone: 'error', text: msg } }));
      pushToast(msg, 'error');
    } finally {
      setVerifyingId(null);
      pointerActionChannelRef.current = null;
    }
  };

  const handleDisconnect = async (channel: PlatformConnection) => {
    if (saveDebounceTimerRef.current !== null) {
      window.clearTimeout(saveDebounceTimerRef.current);
      saveDebounceTimerRef.current = null;
    }
    persistVerifiedHandleLock(channel.platform, null, user.uid);
    dirtyChannelIdsRef.current.delete(channel.id);
    const isIg = channel.platform === 'instagram';

    const nextChannels = draftChannelsRef.current.map((ch) =>
      ch.id !== channel.id
        ? ch
        : {
            ...ch,
            handle: '',
            channelUrl: '',
            verified: false,
            verifiedAt: undefined,
            verifiedHandle: undefined,
            verifiedUid: undefined,
            verificationVersion: undefined,
            verificationMethod: undefined,
            ownershipStatus: 'unverified',
            lastSyncedAt: undefined,
            metric1Value: '0',
            metric2Value: isIg ? '—' : '0',
            engagementRate: null,
            postsSampled: undefined,
            engagementBasis: undefined,
            engagementNote: undefined,
            activeRate: undefined,
            subscribers: undefined,
            hiddenSubscriberCount: undefined,
          }
    );

    draftChannelsRef.current = nextChannels;
    setChannels(nextChannels);
    setHandleSaveStateById((prev) => {
      const copy = { ...prev };
      delete copy[channel.id];
      return copy;
    });
    setStatusById((prev) => {
      const copy = { ...prev };
      delete copy[channel.id];
      return copy;
    });

    try {
      await savePlatformChanges({ channels: nextChannels, bioCode: activeBioCode });
      pushToast(`${channel.name} disconnected.`, 'info');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to disconnect channel.', 'error');
    } finally {
      pointerActionChannelRef.current = null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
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
          className="min-h-[40px] px-4 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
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
          className="min-h-[40px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer"
        >
          Inquiries
        </button>
      </nav>

      {/* Bio-Code Assay Banner */}
      <section className="assay-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] assay-stamp font-mono text-[10px] uppercase tracking-[0.12em] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Anti-Spoof Bio-Code Assay · {verifiedCount}/{channels.length} Verified
          </span>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-[1.05] text-[#111214]">
            Verify channel ownership &amp; lock live telemetry
          </h1>
          <p className="font-body text-[14px] text-[#5C5E63] leading-relaxed">
            Paste your personal Bio-Code into your channel bio or server description, then click{' '}
            <strong className="text-[#111214]">Verify Ownership</strong>. All follower, view, and
            engagement metrics are API-synced and read-only.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="assay-inset px-5 py-4 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686A70]">
              Your Bio-Code
            </p>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[22px] font-bold text-[#0E6B4B] tracking-wider">
                {activeBioCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy Bio-Code"
                className="min-w-[38px] min-h-[38px] rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] flex items-center justify-center text-[#111214] cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
          <KredoHallmark size={60} verified={verifiedCount > 0} />
        </div>
      </section>

      {/* Compulsory Verification API Keys Panel (Always Visible) */}
      <section className="assay-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 pb-4 border-b border-[#E6E2D8]">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-[10px] assay-inset flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-[#0E6B4B]" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-[24px] leading-none text-[#111214]">
                  Required Verification API Keys
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] font-mono text-[10px] uppercase tracking-[0.1em] font-semibold">
                  Compulsory
                </span>
              </div>
              <p className="font-body text-[13px] text-[#5C5E63] leading-relaxed">
                You must enter your own YouTube Data API v3 key and Instagram RapidAPI key to verify
                ownership and fetch live metrics (stored locally per account). Discord invites use the
                public invite endpoint and need no key.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openGuideModal('youtube', 0)}
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#EEF5F1] border border-[#0E6B4B]/35 hover:border-[#0E6B4B] text-[#0E6B4B] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              YouTube Guide (9 Photos)
            </button>
            <button
              type="button"
              onClick={() => openGuideModal('instagram', 0)}
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#111214] text-[#111214] font-body text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0E6B4B]" />
              Instagram Guide (3 Steps)
            </button>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-mono text-[10px] uppercase tracking-[0.1em] font-semibold ${
                ytApiKey.trim() && igApiKey.trim()
                  ? 'assay-stamp'
                  : 'bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318]'
              }`}
            >
              {[ytApiKey.trim(), igApiKey.trim()].filter(Boolean).length}/2 Keys Entered
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="yt-required-api-key"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#111214] font-semibold"
                >
                  YouTube Data API v3 Key <span className="text-[#B42318]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => openGuideModal('youtube', 0)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#EEF5F1] border border-[#0E6B4B]/30 hover:border-[#0E6B4B] font-mono text-[11px] font-semibold text-[#0E6B4B] whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  Visual Guide · 9 Photos
                </button>
              </div>
              <span
                className={`px-2 py-0.5 rounded-[4px] font-mono text-[9px] uppercase tracking-[0.1em] font-semibold ${
                  ytApiKey.trim()
                    ? 'assay-stamp'
                    : 'bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318]'
                }`}
              >
                {ytApiKey.trim() ? 'Ready' : 'Required'}
              </span>
            </div>
            <div className="relative">
              <input
                ref={ytKeyInputRef}
                id="yt-required-api-key"
                type={showYtKey ? 'text' : 'password'}
                required
                aria-required="true"
                value={ytApiKey}
                onChange={(e) => setYtApiKey(e.target.value)}
                onFocus={() => setInlineGuideTab('youtube')}
                placeholder="AIza... (Required to verify YouTube)"
                className="w-full min-h-[44px] pl-3.5 pr-11 assay-input font-mono text-[12px]"
              />
              <button
                type="button"
                onClick={() => setShowYtKey((v) => !v)}
                aria-label={showYtKey ? 'Hide YouTube API key' : 'Show YouTube API key'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-[8px] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
              >
                {showYtKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="font-mono text-[10px] text-[#686A70]">
              Google Cloud Console → YouTube Data API v3
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="ig-required-api-key"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#111214] font-semibold"
                >
                  Instagram RapidAPI Key <span className="text-[#B42318]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => openGuideModal('instagram', 0)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#EEF5F1] border border-[#0E6B4B]/30 hover:border-[#0E6B4B] font-mono text-[11px] font-semibold text-[#0E6B4B] whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  Visual Guide · 3 Steps
                </button>
              </div>
              <span
                className={`px-2 py-0.5 rounded-[4px] font-mono text-[9px] uppercase tracking-[0.1em] font-semibold ${
                  igApiKey.trim()
                    ? 'assay-stamp'
                    : 'bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318]'
                }`}
              >
                {igApiKey.trim() ? 'Ready' : 'Required'}
              </span>
            </div>
            <div className="relative">
              <input
                ref={igKeyInputRef}
                id="ig-required-api-key"
                type={showIgKey ? 'text' : 'password'}
                required
                aria-required="true"
                value={igApiKey}
                onChange={(e) => setIgApiKey(e.target.value)}
                onFocus={() => setInlineGuideTab('instagram')}
                placeholder="RapidAPI key (Required to verify Instagram)"
                className="w-full min-h-[44px] pl-3.5 pr-11 assay-input font-mono text-[12px]"
              />
              <button
                type="button"
                onClick={() => setShowIgKey((v) => !v)}
                aria-label={showIgKey ? 'Hide Instagram API key' : 'Show Instagram API key'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-[8px] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
              >
                {showIgKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="font-mono text-[10px] text-[#686A70]">
              RapidAPI → instagram-scraper-stable-api
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="font-mono text-[11px] text-[#686A70]">
            Keys never leave your browser except in direct verification API requests.
          </p>
          <div className="flex items-center gap-2">
            {(ytApiKey.trim() || igApiKey.trim()) && (
              <button
                type="button"
                onClick={handleClearSavedKeys}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#B42318] text-[#5C5E63] hover:text-[#B42318] font-body text-[13px] font-medium cursor-pointer"
              >
                Clear Keys
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveRequiredKeys}
              className="min-h-[44px] px-5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer"
            >
              Save Required API Keys
            </button>
          </div>
        </div>

        <InlineApiKeyWalkthrough
          isOpen={isInlineGuideOpen}
          onToggle={() => setInlineGuideManualOpen(!isInlineGuideOpen)}
          activeTab={inlineGuideTab}
          onTabChange={setInlineGuideTab}
          onOpenFullGuide={openGuideModal}
        />
      </section>

      {/* 3 Channel Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {channels.map((ch) => {
          const isBusy = verifyingId === ch.id;
          const cardStatus = statusById[ch.id];
          const placeholderText =
            ch.platform === 'discord'
              ? 'e.g. discord.gg/yourserver'
              : 'e.g. @yourhandle';

          return (
            <article key={ch.id} className="assay-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E6E2D8]">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-[10px] assay-inset flex items-center justify-center">
                      <PlatformIcon platform={ch.platform} className="w-5 h-5 text-[#111214]" />
                    </span>
                    <div>
                      <h2 className="font-serif text-[24px] leading-none text-[#111214]">
                        {ch.name}
                      </h2>
                      <p className="font-mono text-[10px] text-[#686A70] mt-1">{ch.footerLabel}</p>
                    </div>
                  </div>

                  {ch.verified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] assay-stamp font-mono text-[10px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      VERIFIED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#F3EFEA] border border-[#E6E2D8] text-[#5C5E63] font-mono text-[10px] font-semibold">
                      UNVERIFIED
                    </span>
                  )}
                </div>

                {/* Controlled Handle Input */}
                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#686A70]">
                      {ch.labelHandleField}
                    </span>
                    {handleSaveStateById[ch.id] === 'saving' && (
                      <span className="font-mono text-[10px] text-[#686A70]">Saving...</span>
                    )}
                    {handleSaveStateById[ch.id] === 'saved' && (
                      <span className="font-mono text-[10px] text-[#0E6B4B]">Saved</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={ch.handle}
                    onChange={(e) => handleChannelInputChange(ch.id, e.target.value)}
                    onBlur={() => {
                      if (pointerActionChannelRef.current === ch.id) return;
                      void flushChannelHandleSave(ch.id);
                    }}
                    placeholder={placeholderText}
                    className="w-full min-h-[44px] px-3.5 assay-input font-mono text-[13px]"
                  />
                </label>

                {/* Read-Only Telemetry Tiles (Strictly <div>, NEVER <input>) */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-[#F3EFEA] border border-[#E6E2D8] rounded-[12px] px-3.5 py-2.5 select-none">
                      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70] inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-[#0E6B4B]" />
                        {ch.metric1Label}
                      </p>
                      <p className="mt-1 font-mono text-[18px] font-bold text-[#111214] tabular-nums">
                        {ch.verified ? ch.metric1Value : '—'}
                      </p>
                    </div>

                    <div className="bg-[#F3EFEA] border border-[#E6E2D8] rounded-[12px] px-3.5 py-2.5 select-none">
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#686A70] inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 text-[#0E6B4B]" />
                          {ch.metric2Label}
                        </p>
                        {ch.platform === 'instagram' && (
                          <EngagementMethodologyTooltip
                            basis="followers"
                            postsSampled={ch.postsSampled}
                          />
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[18px] font-bold text-[#111214] tabular-nums">
                        {ch.verified ? ch.metric2Value : '—'}
                      </p>
                    </div>
                  </div>

                  {/* Secondary computed telemetry strip */}
                  {ch.platform === 'youtube' && (
                    <div className="bg-[#FAF8F5] border border-[#E6E2D8] rounded-[10px] px-3.5 py-2 flex items-center justify-between gap-2 select-none">
                      <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#686A70]">
                        <Lock className="w-2.5 h-2.5 text-[#0E6B4B]" />
                        ER by Views
                        <EngagementMethodologyTooltip
                          basis="views"
                          postsSampled={ch.postsSampled}
                          align="left"
                        />
                      </div>
                      <span className="font-mono text-[12px] font-bold text-[#0E6B4B] tabular-nums">
                        {ch.verified && typeof ch.engagementRate === 'number'
                          ? `${ch.engagementRate}% (${ch.postsSampled ?? 10} uploads)`
                          : ch.verified && ch.engagementNote
                          ? ch.engagementNote
                          : '—'}
                      </span>
                    </div>
                  )}

                  {ch.platform === 'discord' && (
                    <div className="bg-[#FAF8F5] border border-[#E6E2D8] rounded-[10px] px-3.5 py-2 flex items-center justify-between gap-2 select-none">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#686A70]">
                        <Lock className="w-2.5 h-2.5 text-[#0E6B4B]" />
                        Active Online Rate
                      </span>
                      <span className="font-mono text-[12px] font-bold text-[#0E6B4B] tabular-nums">
                        {ch.verified && typeof ch.activeRate === 'number'
                          ? `${ch.activeRate}%`
                          : '—'}
                      </span>
                    </div>
                  )}

                  <p className="font-mono text-[10px] text-[#686A70]">
                    Read-only API telemetry · Locked against manual edits
                  </p>
                </div>

                {/* Required API Key Status */}
                {ch.platform === 'discord' ? (
                  <div className="rounded-[10px] bg-[#FAF8F5] border border-[#E6E2D8] px-3 py-2 font-mono text-[10px] text-[#5C5E63]">
                    No API key needed · Uses public Discord invite endpoint
                  </div>
                ) : (ch.platform === 'youtube' ? Boolean(ytApiKey.trim()) : Boolean(igApiKey.trim())) ? (
                  <div className="rounded-[10px] bg-[#EEF5F1] border border-[#0E6B4B]/25 px-3 py-2 font-mono text-[10px] text-[#0E6B4B] flex items-center justify-between gap-2">
                    <span>
                      {ch.platform === 'youtube'
                        ? 'YouTube Data API v3 key ready'
                        : 'Instagram RapidAPI key ready'}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openGuideModal(ch.platform === 'youtube' ? 'youtube' : 'instagram', 0)
                        }
                        className="underline cursor-pointer"
                      >
                        Guide
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          focusApiKeyField(ch.platform === 'youtube' ? 'youtube' : 'instagram')
                        }
                        className="underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] px-3 py-2.5 space-y-2">
                    <p className="font-mono text-[10px] text-[#B42318]">
                      Required: Enter{' '}
                      {ch.platform === 'youtube' ? 'YouTube Data API v3' : 'Instagram RapidAPI'} key
                      above before verifying
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          focusApiKeyField(ch.platform === 'youtube' ? 'youtube' : 'instagram')
                        }
                        className="px-2.5 py-1 rounded-[6px] bg-[#FFFFFF] border border-[#FECDCA] hover:border-[#B42318] font-mono text-[10px] font-semibold text-[#B42318] whitespace-nowrap cursor-pointer"
                      >
                        Enter Key →
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openGuideModal(ch.platform === 'youtube' ? 'youtube' : 'instagram', 0)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#EEF5F1] border border-[#0E6B4B]/30 hover:border-[#0E6B4B] font-mono text-[10px] font-semibold text-[#0E6B4B] whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" />
                        See Visual Guide
                      </button>
                    </div>
                  </div>
                )}

                {cardStatus && (
                  <div
                    role="status"
                    className={`rounded-[10px] px-3.5 py-2.5 font-body text-[12px] leading-relaxed border ${
                      cardStatus.tone === 'success'
                        ? 'bg-[#EEF5F1] border-[#0E6B4B]/25 text-[#0E6B4B]'
                        : cardStatus.tone === 'warn'
                        ? 'bg-[#FEF6EC] border-[#F2D3A4] text-[#8A5300]'
                        : 'bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]'
                    }`}
                  >
                    <span className="inline-flex items-start gap-1.5">
                      {cardStatus.tone === 'warn' && <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                      <span>{cardStatus.text}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#E6E2D8]">
                <button
                  type="button"
                  disabled={isBusy}
                  onMouseDown={() => {
                    pointerActionChannelRef.current = ch.id;
                    window.setTimeout(() => {
                      if (pointerActionChannelRef.current === ch.id) {
                        pointerActionChannelRef.current = null;
                      }
                    }, 250);
                  }}
                  onClick={() => handleVerify(ch)}
                  className="flex-1 min-h-[44px] px-4 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                  {isBusy
                    ? 'Verifying...'
                    : ch.verified
                    ? 'Re-Sync Live Stats'
                    : 'Verify Ownership'}
                </button>

                {ch.handle && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onMouseDown={() => {
                      pointerActionChannelRef.current = ch.id;
                      window.setTimeout(() => {
                        if (pointerActionChannelRef.current === ch.id) {
                          pointerActionChannelRef.current = null;
                        }
                      }, 250);
                    }}
                    onClick={() => handleDisconnect(ch)}
                    title={`Disconnect ${ch.name}`}
                    aria-label={`Disconnect ${ch.name}`}
                    className="min-w-[44px] min-h-[44px] rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#B42318] text-[#5C5E63] hover:text-[#B42318] flex items-center justify-center cursor-pointer"
                  >
                    <Unlink className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <ApiKeyGuideModal
        isOpen={guideModalState !== null}
        initialTab={guideModalState?.tab ?? 'youtube'}
        initialStepIndex={guideModalState?.stepIndex ?? 0}
        onClose={() => setGuideModalState(null)}
      />
    </div>
  );
}
