import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { initGlobalErrorMonitoring } from '../lib/telemetry';

interface AuthSessionBoundaryProps {
  children: React.ReactNode;
}

/**
 * Isolates all downstream application contexts and state per authenticated Firebase UID.
 * When a user signs out or switches accounts, the React subtree remounts cleanly via `key`,
 * guaranteeing zero cross-account draft, inquiry, or verification state leakage.
 */
export const AuthSessionBoundary: React.FC<AuthSessionBoundaryProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const prevUidRef = useRef<string | null>(null);

  useEffect(() => {
    initGlobalErrorMonitoring();
  }, []);

  useEffect(() => {
    if (loading) return;
    const nextUid = user?.uid ?? null;
    if (prevUidRef.current && prevUidRef.current !== nextUid) {
      // Clear any transient session diagnostics or drafts on account transition
      try {
        window.sessionStorage.removeItem('kitfolio_active_draft');
      } catch {
        // ignore storage errors
      }
    }
    prevUidRef.current = nextUid;
  }, [user?.uid, loading]);

  const sessionKey = user?.uid ? `uid:${user.uid}` : 'session:guest';

  return <React.Fragment key={sessionKey}>{children}</React.Fragment>;
};
