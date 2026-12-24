import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
} from 'firebase/firestore';
import { removeUndefinedRecursively } from '../lib/cleanPayload';
import { buildFirestoreErrorInfo, db, OperationType } from '../lib/firebase';
import { logDiagnosticEvent } from '../lib/telemetry';
import { useAuth } from './AuthContext';
import { CreatorProfile, CurrencyMode } from '../types/kredo';
import { ParsedRoute, parseRoute } from '../utils/kredoUiState';

import {
  CookieConsentRecord,
  loadCookieConsent,
  saveCookieConsent,
} from '../utils/cookieConsent';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface UiContextValue {
  pathname: string;
  route: ParsedRoute;
  navigate: (path: string) => void;
  currency: CurrencyMode;
  setCurrency: (mode: CurrencyMode) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  savedCreatorIds: string[];
  saveCreator: (creator: CreatorProfile | string) => void;
  removeSavedCreator: (creatorId: string) => void;
  isCreatorSaved: (creatorId: string) => boolean;
  pitchTarget: CreatorProfile | null;
  pitchDefaultPackageId: string | undefined;
  openPitch: (creator: CreatorProfile, defaultPackageId?: string) => void;
  closePitch: () => void;
  storyFlexCreator: CreatorProfile | null;
  openStoryFlex: (creator: CreatorProfile) => void;
  closeStoryFlex: () => void;
  qrCreator: CreatorProfile | null;
  openQrModal: (creator: CreatorProfile) => void;
  closeQrModal: () => void;
  cookieConsent: CookieConsentRecord | null;
  cookieModalOpen: boolean;
  openCookieSettings: () => void;
  closeCookieSettings: () => void;
  updateCookieConsent: (analytics: boolean) => void;
}

const UiContext = createContext<UiContextValue | null>(null);

function resolveInitialPath(): string {
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    return window.location.hash.slice(1);
  }
  return window.location.pathname || '/';
}

export function UiProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();

  const [pathname, setPathname] = useState<string>(resolveInitialPath);
  const [currency, setCurrency] = useState<CurrencyMode>('INR');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [savedCreatorIds, setSavedCreatorIds] = useState<string[]>([]);

  const [pitchTarget, setPitchTarget] = useState<CreatorProfile | null>(null);
  const [pitchDefaultPackageId, setPitchDefaultPackageId] = useState<string | undefined>(undefined);
  const [storyFlexCreator, setStoryFlexCreator] = useState<CreatorProfile | null>(null);
  const [qrCreator, setQrCreator] = useState<CreatorProfile | null>(null);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentRecord | null>(() =>
    loadCookieConsent()
  );
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  const shortlistKey = `kredo_saved_creators_${user?.uid ?? 'guest'}`;
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (authLoading) return;

    if (!uid) {
      try {
        const raw = window.localStorage.getItem(shortlistKey);
        setSavedCreatorIds(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        setSavedCreatorIds([]);
      }
      return;
    }

    const q = query(collection(db, 'brand_private', uid, 'saved_creators'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const ids = snapshot.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return String(data.creatorUid || d.id);
        });
        setSavedCreatorIds(ids);
        try {
          window.localStorage.setItem(shortlistKey, JSON.stringify(ids));
        } catch {
          // ignore
        }
      },
      (error) => {
        logDiagnosticEvent(
          'firestore',
          'Failed to subscribe to saved_creators',
          'warn',
          buildFirestoreErrorInfo(error, OperationType.LIST, `brand_private/${uid}/saved_creators`)
        );
        try {
          const raw = window.localStorage.getItem(shortlistKey);
          setSavedCreatorIds(raw ? (JSON.parse(raw) as string[]) : []);
        } catch {
          setSavedCreatorIds([]);
        }
      }
    );

    return unsubscribe;
  }, [authLoading, uid, shortlistKey]);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(resolveInitialPath());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.length > 1 && !hash.startsWith('#/')) {
      const targetId = hash.slice(1);
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [pathname]);

  const navigate = useCallback((nextPath: string) => {
    const normalized = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
    const [pathPart, hashPart] = normalized.split('#');
    const cleanPath = pathPart || '/';
    if (window.location.pathname !== cleanPath || (window.location.hash || '') !== (hashPart ? `#${hashPart}` : '')) {
      window.history.pushState({}, '', normalized);
    }
    setPathname(cleanPath);
    if (hashPart) {
      window.setTimeout(() => {
        document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'success') => {
      setToasts((prev) => {
        if (prev.some((t) => t.message === message && t.tone === tone)) return prev;
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        window.setTimeout(() => {
          setToasts((p) => p.filter((toast) => toast.id !== id));
        }, 3600);
        return [...prev.slice(-3), { id, message, tone }];
      });
    },
    []
  );

  const saveCreator = useCallback(
    (creatorOrId: CreatorProfile | string) => {
      const creatorObj = typeof creatorOrId === 'string' ? null : creatorOrId;
      const creatorId = creatorObj ? creatorObj.ownerUid || creatorObj.id : String(creatorOrId);

      setSavedCreatorIds((prev) => {
        if (prev.includes(creatorId)) return prev;
        const next = [creatorId, ...prev];
        try {
          window.localStorage.setItem(shortlistKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (uid) {
        const docPayload = removeUndefinedRecursively({
          creatorUid: creatorId,
          username: (creatorObj?.slug || creatorId).slice(0, 64),
          displayName: (creatorObj?.name || creatorId).slice(0, 100),
          profilePhoto: creatorObj?.avatarUrl || '',
          location: creatorObj?.location || '',
          categories: creatorObj?.niches || [],
          platforms: creatorObj
            ? creatorObj.channels
                .filter((c) => Boolean(c.handle.trim()) || c.verified)
                .map((c) => c.platform)
            : [],
          avgEngagementRate: creatorObj?.avgEngagement,
          savedAt: new Date().toISOString(),
        });
        void setDoc(doc(db, 'brand_private', uid, 'saved_creators', creatorId), docPayload, {
          merge: true,
        }).catch((error) => {
          logDiagnosticEvent(
            'firestore',
            'Failed to save creator bookmark',
            'warn',
            buildFirestoreErrorInfo(
              error,
              OperationType.WRITE,
              `brand_private/${uid}/saved_creators/${creatorId}`
            )
          );
        });
      }

      pushToast('Creator added to your Saved Shortlist.');
    },
    [shortlistKey, pushToast, uid]
  );

  const removeSavedCreator = useCallback(
    (creatorId: string) => {
      setSavedCreatorIds((prev) => {
        const next = prev.filter((id) => id !== creatorId);
        try {
          window.localStorage.setItem(shortlistKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (uid) {
        void deleteDoc(doc(db, 'brand_private', uid, 'saved_creators', creatorId)).catch(
          (error) => {
            logDiagnosticEvent(
              'firestore',
              'Failed to remove creator bookmark',
              'warn',
              buildFirestoreErrorInfo(
                error,
                OperationType.DELETE,
                `brand_private/${uid}/saved_creators/${creatorId}`
              )
            );
          }
        );
      }

      pushToast('Removed from Saved Shortlist.', 'info');
    },
    [shortlistKey, pushToast, uid]
  );

  const isCreatorSaved = useCallback(
    (creatorId: string) => savedCreatorIds.includes(creatorId),
    [savedCreatorIds]
  );

  const openPitch = useCallback((creator: CreatorProfile, defaultPackageId?: string) => {
    setPitchTarget(creator);
    setPitchDefaultPackageId(defaultPackageId);
  }, []);

  const closePitch = useCallback(() => {
    setPitchTarget(null);
    setPitchDefaultPackageId(undefined);
  }, []);

  const openStoryFlex = useCallback((creator: CreatorProfile) => {
    setStoryFlexCreator(creator);
  }, []);

  const closeStoryFlex = useCallback(() => {
    setStoryFlexCreator(null);
  }, []);

  const openQrModal = useCallback((creator: CreatorProfile) => {
    setQrCreator(creator);
  }, []);

  const closeQrModal = useCallback(() => {
    setQrCreator(null);
  }, []);

  const openCookieSettings = useCallback(() => {
    setCookieModalOpen(true);
  }, []);

  const closeCookieSettings = useCallback(() => {
    setCookieModalOpen(false);
  }, []);

  const updateCookieConsent = useCallback((analytics: boolean) => {
    const saved = saveCookieConsent(analytics);
    setCookieConsent(saved);
    setCookieModalOpen(false);
  }, []);

  const route = useMemo(() => parseRoute(pathname), [pathname]);

  return (
    <UiContext.Provider
      value={{
        pathname,
        route,
        navigate,
        currency,
        setCurrency,
        toasts,
        pushToast,
        dismissToast,
        savedCreatorIds,
        saveCreator,
        removeSavedCreator,
        isCreatorSaved,
        pitchTarget,
        pitchDefaultPackageId,
        openPitch,
        closePitch,
        storyFlexCreator,
        openStoryFlex,
        closeStoryFlex,
        qrCreator,
        openQrModal,
        closeQrModal,
        cookieConsent,
        cookieModalOpen,
        openCookieSettings,
        closeCookieSettings,
        updateCookieConsent,
      }}
    >
      {children}
    </UiContext.Provider>
  );
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) {
    throw new Error('useUi must be used inside UiProvider');
  }
  return ctx;
}
