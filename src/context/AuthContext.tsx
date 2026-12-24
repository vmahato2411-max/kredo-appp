import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  linkWithPopup,
  linkWithCredential,
  unlink,
  EmailAuthProvider,
  AuthCredential,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { logDiagnosticEvent, trackUsageMetric, checkAndTrackRate } from '../lib/telemetry';

export interface PendingAccountConflict {
  email: string;
  credential: AuthCredential;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  isGoogleLoading: boolean;
  authError: string | null;
  pendingConflict: PendingAccountConflict | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  linkGoogleAccount: () => Promise<void>;
  linkEmailPassword: (password: string) => Promise<void>;
  unlinkProvider: (providerId: string) => Promise<void>;
  resolveAccountConflict: (password: string) => Promise<void>;
  clearPendingConflict: () => void;
  signOutUser: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function getAuthErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please double check and try again.';
    case 'auth/too-many-requests':
      return 'Access to this account has been temporarily paused due to many attempts. Please try again shortly or reset your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing authorization.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in request is already in progress.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please confirm your password to safely link Google to your existing profile.';
    case 'auth/credential-already-in-use':
      return 'This Google account is already linked to another Kitfolio profile.';
    case 'auth/provider-already-linked':
      return 'Google authentication is already linked to your account.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google authentication in Firebase. Please add this domain to Authorized Domains in Firebase Console.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in provider is not enabled in Firebase Authentication. Please enable Google provider in Firebase Console.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/configuration-not-found':
      return 'Firebase Authentication configuration error. Please verify your Firebase project setup and API keys.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please verify your internet connection.';
    default:
      return 'Authentication failed. Please verify your credentials and try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingConflict, setPendingConflict] = useState<PendingAccountConflict | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        // Ensure user document exists in Firestore without overwriting existing creator profile data
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const creatorPrivateRef = doc(db, 'creator_private', currentUser.uid);
          const docSnap = await getDoc(userDocRef);
          const now = new Date().toISOString();

          if (!docSnap.exists()) {
            await setDoc(userDocRef, {
              email: currentUser.email || '',
              displayName: currentUser.displayName || '',
              photoURL: currentUser.photoURL || '',
              role: 'creator',
              createdAt: now,
              updatedAt: now,
            });
            await setDoc(creatorPrivateRef, {
              email: currentUser.email || '',
              displayName: currentUser.displayName || '',
              updatedAt: now,
            }, { merge: true });
          } else {
            const existing = docSnap.data();
            await setDoc(
              userDocRef,
              {
                email: currentUser.email || existing?.email || '',
                // Preserve custom creator name/photo if already set in Firestore
                displayName: existing?.displayName || currentUser.displayName || '',
                photoURL: existing?.photoURL || currentUser.photoURL || '',
                updatedAt: now,
              },
              { merge: true }
            );
            // Also ensure creator_private has contact email synced
            if (currentUser.email) {
              await setDoc(
                creatorPrivateRef,
                {
                  email: currentUser.email,
                  updatedAt: now,
                },
                { merge: true }
              );
            }
          }
        } catch {
          // Ignore offline or initial document fetch notice
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => {
    setAuthError(null);
  };

  const clearPendingConflict = () => {
    setPendingConflict(null);
    setAuthError(null);
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const rate = checkAndTrackRate('auth_attempts', {
      maxAllowed: 8,
      windowSeconds: 60,
      label: 'Authentication Attempts',
    });
    if (rate.isExcessive) {
      const throttledMsg = 'Too many authentication attempts. Please wait a moment before trying again.';
      setAuthError(throttledMsg);
      throw new Error(throttledMsg);
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      trackUsageMetric('auth_sign_in_success');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Email sign-in failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
    setAuthError(null);
    const rate = checkAndTrackRate('auth_attempts', {
      maxAllowed: 8,
      windowSeconds: 60,
      label: 'Authentication Attempts',
    });
    if (rate.isExcessive) {
      const throttledMsg = 'Too many registration attempts. Please wait a moment before trying again.';
      setAuthError(throttledMsg);
      throw new Error(throttledMsg);
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      trackUsageMetric('auth_sign_up_success');
      if (displayName && displayName.trim()) {
        await updateProfile(userCredential.user, {
          displayName: displayName.trim(),
        });
      }

      // Record profile in Firestore
      try {
        const now = new Date().toISOString();
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          email: userCredential.user.email || '',
          displayName: displayName?.trim() || '',
          photoURL: '',
          role: 'creator',
          createdAt: now,
          updatedAt: now,
        });
      } catch (dbErr) {
        logDiagnosticEvent('firestore', 'Initial user doc creation notice', 'warn', dbErr);
      }
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Email sign-up failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const signInWithGoogle = async (): Promise<void> => {
    setAuthError(null);
    setIsGoogleLoading(true);
    const rate = checkAndTrackRate('auth_attempts', {
      maxAllowed: 8,
      windowSeconds: 60,
      label: 'Authentication Attempts',
    });
    if (rate.isExcessive) {
      setIsGoogleLoading(false);
      const throttledMsg = 'Too many authentication attempts. Please wait a moment before trying again.';
      setAuthError(throttledMsg);
      throw new Error(throttledMsg);
    }

    // Request only the minimum identity information: profile and email
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      await signInWithPopup(auth, provider);
      trackUsageMetric('auth_google_sign_in_success');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Google sign-in failure', 'error', err);
      if (err?.code === 'auth/account-exists-with-different-credential') {
        const pendingCred = GoogleAuthProvider.credentialFromError(err);
        const conflictEmail = err?.customData?.email || '';
        if (pendingCred && conflictEmail) {
          setPendingConflict({ email: conflictEmail, credential: pendingCred });
        }
      }
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const linkGoogleAccount = async (): Promise<void> => {
    setAuthError(null);
    if (!auth.currentUser) {
      const msg = 'You must be signed in to link a Google account.';
      setAuthError(msg);
      throw new Error(msg);
    }
    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await linkWithPopup(auth.currentUser, provider);
      trackUsageMetric('auth_link_google_success');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Link Google failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const linkEmailPassword = async (password: string): Promise<void> => {
    setAuthError(null);
    if (!auth.currentUser || !auth.currentUser.email) {
      const msg = 'You must be signed in with an email address to link a password.';
      setAuthError(msg);
      throw new Error(msg);
    }
    try {
      const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
      await linkWithCredential(auth.currentUser, credential);
      trackUsageMetric('auth_link_email_success');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Link email/password failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const unlinkProvider = async (providerId: string): Promise<void> => {
    setAuthError(null);
    if (!auth.currentUser) return;
    try {
      await unlink(auth.currentUser, providerId);
      trackUsageMetric('auth_unlink_provider_success');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Unlink provider failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const resolveAccountConflict = async (password: string): Promise<void> => {
    setAuthError(null);
    if (!pendingConflict) return;
    try {
      const userCred = await signInWithEmailAndPassword(auth, pendingConflict.email, password);
      await linkWithCredential(userCred.user, pendingConflict.credential);
      setPendingConflict(null);
      trackUsageMetric('auth_conflict_resolved');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Resolve account conflict failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const signOutUser = async (): Promise<void> => {
    setAuthError(null);
    try {
      await signOut(auth);
      setPendingConflict(null);
      trackUsageMetric('auth_sign_out');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Sign-out failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      trackUsageMetric('auth_password_reset_sent');
    } catch (err: any) {
      logDiagnosticEvent('auth', 'Password reset failure', 'error', err);
      const message = getAuthErrorMessage(err?.code || '');
      setAuthError(message);
      throw new Error(message);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGoogleLoading,
        authError,
        pendingConflict,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        linkGoogleAccount,
        linkEmailPassword,
        unlinkProvider,
        resolveAccountConflict,
        clearPendingConflict,
        signOutUser,
        sendPasswordReset,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
