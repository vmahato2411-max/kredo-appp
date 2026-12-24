import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  getToken,
  AppCheck,
} from 'firebase/app-check';
import type { FirebaseApp } from 'firebase/app';
import firebaseConfig from '../../firebase-applet-config.json';
import { logDiagnosticEvent, trackUsageMetric } from './telemetry';

export interface AppCheckDiagnosticInfo {
  isInitialized: boolean;
  providerType: 'recaptcha-v3' | 'recaptcha-enterprise' | 'debug-token' | 'none';
  enforcementStatus: 'monitoring' | 'enforcing' | 'unconfigured';
  siteKeyConfigured: boolean;
  isDevelopment: boolean;
  debugTokenActive: boolean;
  tokenStatus: 'verified' | 'unconfigured' | 'standby' | 'error' | 'pending';
  lastTokenTimestamp?: string;
  lastError?: string;
}

const isDevEnvironment = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);

let appCheckInstance: AppCheck | null = null;
let currentDiagnosticInfo: AppCheckDiagnosticInfo = {
  isInitialized: false,
  providerType: 'none',
  enforcementStatus: 'unconfigured',
  siteKeyConfigured: false,
  isDevelopment: isDevEnvironment,
  debugTokenActive: false,
  tokenStatus: 'pending',
};

/**
 * Initializes Firebase App Check with the passed FirebaseApp instance.
 * 
 * Production-safety rules:
 * 1. App Check is initialized once per Firebase app instance.
 * 2. If the site key is not configured, we do not fake credentials or claim App Check is active.
 *    We report clear diagnostic status and remaining Firebase Console setup steps.
 * 3. In dev mode with a valid key, auto-debug tokens are enabled.
 * 4. Automatic token refresh is maintained (isTokenAutoRefreshEnabled: true).
 */
export function initializeKitfolioAppCheck(app: FirebaseApp): AppCheck | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (appCheckInstance) {
    return appCheckInstance;
  }

  const isDev =
    isDevEnvironment ||
    window.location.hostname === 'localhost' ||
    window.location.hostname.includes('127.0.0.1') ||
    window.location.hostname.includes('ais-dev-');

  // Check for reCAPTCHA key from Vite env or config
  const recaptchaKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RECAPTCHA_SITE_KEY) ||
    (firebaseConfig as any).recaptchaSiteKey ||
    '';

  const hasValidSiteKey = typeof recaptchaKey === 'string' && recaptchaKey.trim().length > 0;

  if (!hasValidSiteKey) {
    // If App Check configuration or its required site key is unavailable in current environment,
    // do not fake it and do not make claims that it is active.
    currentDiagnosticInfo = {
      isInitialized: false,
      providerType: 'none',
      enforcementStatus: 'unconfigured',
      siteKeyConfigured: false,
      isDevelopment: isDev,
      debugTokenActive: false,
      tokenStatus: 'unconfigured',
      lastError: 'App Check reCAPTCHA v3 site key is not configured. Setup required in Firebase Console.',
    };

    logDiagnosticEvent(
      'app-check',
      'App Check is unconfigured: reCAPTCHA site key missing. Firebase Console setup required for enforcement.',
      'info'
    );
    return null;
  }

  try {
    if (isDev) {
      (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      currentDiagnosticInfo.debugTokenActive = true;
    }

    const provider = new ReCaptchaV3Provider(recaptchaKey.trim());
    appCheckInstance = initializeAppCheck(app, {
      provider,
      isTokenAutoRefreshEnabled: true,
    });

    currentDiagnosticInfo = {
      isInitialized: true,
      providerType: isDev ? 'debug-token' : 'recaptcha-v3',
      enforcementStatus: 'monitoring',
      siteKeyConfigured: true,
      isDevelopment: isDev,
      debugTokenActive: isDev,
      tokenStatus: 'verified',
      lastTokenTimestamp: new Date().toISOString(),
    };

    logDiagnosticEvent('app-check', 'App Check active with ReCaptchaV3Provider', 'info');
    trackUsageMetric('appcheck_initialized_recaptcha');
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    currentDiagnosticInfo = {
      ...currentDiagnosticInfo,
      isInitialized: false,
      tokenStatus: 'error',
      lastError: errorMsg,
    };
    logDiagnosticEvent('app-check', 'App Check initialization notice', 'warn', errorMsg);
  }

  return appCheckInstance;
}

/**
 * Returns current App Check diagnostic status for admin panel inspection.
 */
export function getAppCheckDiagnosticInfo(): AppCheckDiagnosticInfo {
  return { ...currentDiagnosticInfo };
}

/**
 * Tests obtaining an App Check token and measures response time.
 */
export async function testAppCheckToken(): Promise<{
  success: boolean;
  latencyMs: number;
  message: string;
}> {
  if (!appCheckInstance) {
    return {
      success: false,
      latencyMs: 0,
      message: 'App Check is unconfigured: reCAPTCHA site key not set. Setup required in Firebase Console.',
    };
  }

  const start = performance.now();
  try {
    await getToken(appCheckInstance, /* forceRefresh */ false);
    const latencyMs = Math.round(performance.now() - start);

    currentDiagnosticInfo.lastTokenTimestamp = new Date().toISOString();
    currentDiagnosticInfo.tokenStatus = 'verified';

    logDiagnosticEvent('app-check', `App Check token verified in ${latencyMs}ms`, 'info');
    trackUsageMetric('appcheck_token_test_success');

    return {
      success: true,
      latencyMs,
      message: `App Check token acquired successfully in ${latencyMs}ms (Provider: ${currentDiagnosticInfo.providerType}).`,
    };
  } catch (err: unknown) {
    const latencyMs = Math.round(performance.now() - start);
    const errorMsg = err instanceof Error ? err.message : String(err);
    currentDiagnosticInfo.tokenStatus = 'error';
    currentDiagnosticInfo.lastError = errorMsg;

    logDiagnosticEvent('app-check', 'App Check token retrieval test failed', 'warn', errorMsg);
    trackUsageMetric('appcheck_token_test_error');

    return {
      success: false,
      latencyMs,
      message: `Token test notice: ${errorMsg}.`,
    };
  }
}
