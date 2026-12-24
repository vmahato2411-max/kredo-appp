/**
 * Kitfolio Centralized Diagnostic Logging & Usage Monitoring
 * 
 * Provides:
 * 1. Safe, sanitized error logging for Auth, Firestore, Storage, and Inquiries
 * 2. User-friendly error message resolution that never leaks internal paths or secrets
 * 3. Basic anonymous usage metrics for platform diagnostic evaluation
 * 4. In-memory & session-backed ring buffer for secure admin diagnostics
 */

export type DiagnosticCategory =
  | 'auth'
  | 'firestore'
  | 'storage'
  | 'inquiry'
  | 'app-check'
  | 'system'
  | 'abuse';

export type DiagnosticSeverity = 'info' | 'warn' | 'error';

export interface DiagnosticLogEntry {
  id: string;
  timestamp: string;
  category: DiagnosticCategory;
  severity: DiagnosticSeverity;
  event: string;
  userFriendlyMessage: string;
  technicalMessage?: string;
  details?: Record<string, unknown>;
}

export interface UsageMetric {
  event: string;
  count: number;
  lastOccurred: string;
}

const MAX_LOG_ENTRIES = 100;
const STORAGE_KEY_LOGS = 'kitfolio_diag_logs';
const STORAGE_KEY_METRICS = 'kitfolio_diag_metrics';

// In-memory buffer
let memoryLogs: DiagnosticLogEntry[] = [];
let memoryMetrics: Record<string, UsageMetric> = {};

// Load stored logs from sessionStorage on initialization
try {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    const rawLogs = window.sessionStorage.getItem(STORAGE_KEY_LOGS);
    if (rawLogs) {
      memoryLogs = JSON.parse(rawLogs).slice(-MAX_LOG_ENTRIES);
    }
    const rawMetrics = window.sessionStorage.getItem(STORAGE_KEY_METRICS);
    if (rawMetrics) {
      memoryMetrics = JSON.parse(rawMetrics);
    }
  }
} catch {
  // Graceful fallback to pure memory
}

function persistLogs() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(memoryLogs));
      window.sessionStorage.setItem(STORAGE_KEY_METRICS, JSON.stringify(memoryMetrics));
    }
  } catch {
    // Non-fatal if storage full or restricted
  }
}

/**
 * Sanitizes errors into professional, end-user friendly messages.
 * Prevents exposing internal Firestore document paths, UIDs, stack traces, or credentials.
 */
export function sanitizeErrorMessage(
  error: unknown,
  category: DiagnosticCategory
): { userMessage: string; technicalMessage: string } {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : JSON.stringify(error || 'Unknown error');

  let userMessage = 'An unexpected error occurred. Please refresh the page and try again.';

  if (category === 'auth') {
    if (rawMessage.includes('invalid-credential') || rawMessage.includes('wrong-password') || rawMessage.includes('user-not-found')) {
      userMessage = 'Invalid email or password. Please verify your credentials and retry.';
    } else if (rawMessage.includes('email-already-in-use')) {
      userMessage = 'An account with this email address already exists. Please sign in instead.';
    } else if (rawMessage.includes('weak-password')) {
      userMessage = 'The selected password is too weak. Please use at least 6 characters.';
    } else if (rawMessage.includes('popup-closed-by-user')) {
      userMessage = 'Sign-in window was closed before completing authorization.';
    } else if (rawMessage.includes('network-request-failed')) {
      userMessage = 'Network connection problem. Please verify your internet connection.';
    } else if (rawMessage.includes('too-many-requests')) {
      userMessage = 'Too many attempts. Access is temporarily paused for security. Please try again shortly.';
    } else {
      userMessage = 'Authentication error. Please check your details and try again.';
    }
  } else if (category === 'firestore') {
    if (rawMessage.includes('permission-denied') || rawMessage.includes('Missing or insufficient permissions')) {
      userMessage = 'Permission denied. You do not have authorization to access or modify this record.';
    } else if (rawMessage.includes('client is offline') || rawMessage.includes('unavailable')) {
      userMessage = 'Database is temporarily unreachable or offline. Please check your internet connection.';
    } else if (rawMessage.includes('not-found')) {
      userMessage = 'The requested profile or resource was not found.';
    } else if (rawMessage.includes('failed-precondition')) {
      userMessage = 'Database request failed verification. Please refresh and try again.';
    } else {
      userMessage = 'Unable to complete database operation at this time.';
    }
  } else if (category === 'storage') {
    if (rawMessage.includes('unauthorized') || rawMessage.includes('permission-denied')) {
      userMessage = 'Storage authorization failed. You can only manage images within your authenticated creator workspace.';
    } else if (rawMessage.includes('cancelled')) {
      userMessage = 'Image upload was cancelled.';
    } else if (rawMessage.includes('quota-exceeded')) {
      userMessage = 'Image upload storage quota limit reached. Please try a smaller file.';
    } else if (rawMessage.includes('too large') || rawMessage.includes('Invalid file format')) {
      userMessage = rawMessage; // already sanitized by validatePortfolioImageFile
    } else {
      userMessage = 'Failed to upload or remove portfolio asset. Please verify file and retry.';
    }
  } else if (category === 'inquiry') {
    if (rawMessage.includes('permission-denied')) {
      userMessage = 'Unable to access partnership inquiry. Access is restricted to designated participants.';
    } else {
      userMessage = 'Failed to transmit or update partnership pitch. Please verify required fields.';
    }
  } else if (category === 'app-check') {
    userMessage = 'App attestation verification notice. Running in monitoring mode.';
  } else if (category === 'abuse') {
    userMessage = 'High activity detected. Actions are temporarily throttled to preserve system availability.';
  } else if (category === 'system') {
    userMessage = 'A client application error occurred. State has been safeguarded.';
  }

  return { userMessage, technicalMessage: rawMessage };
}

/**
 * Logs an error or event into the diagnostic ring buffer with full sanitization.
 */
export function logDiagnosticEvent(
  category: DiagnosticCategory,
  event: string,
  severity: DiagnosticSeverity = 'info',
  errorOrMessage?: unknown,
  details?: Record<string, unknown>
): DiagnosticLogEntry {
  const { userMessage, technicalMessage } = sanitizeErrorMessage(errorOrMessage, category);

  const entry: DiagnosticLogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
    category,
    severity,
    event,
    userFriendlyMessage: userMessage,
    technicalMessage: import.meta.env.DEV ? technicalMessage : undefined,
    details: details ? sanitizeDetails(details) : undefined,
  };

  memoryLogs.push(entry);
  if (memoryLogs.length > MAX_LOG_ENTRIES) {
    memoryLogs.shift();
  }

  persistLogs();

  // In development, log non-intrusively to browser debug console
  if (import.meta.env.DEV) {
    const prefix = `[Kitfolio Diagnostic:${category.toUpperCase()}]`;
    console.debug(prefix, event, technicalMessage, details);
  }

  return entry;
}

/**
 * Tracks anonymous usage metrics for basic platform health monitoring.
 */
export function trackUsageMetric(eventName: string): void {
  const now = new Date().toISOString();
  const current = memoryMetrics[eventName] || { event: eventName, count: 0, lastOccurred: now };
  current.count += 1;
  current.lastOccurred = now;
  memoryMetrics[eventName] = current;
  persistLogs();
}

/**
 * Strips potential sensitive auth tokens, passwords, or personal keys from details
 */
function sanitizeDetails(details: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(details)) {
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes('password') ||
      lowerKey.includes('token') ||
      lowerKey.includes('secret') ||
      lowerKey.includes('key')
    ) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
}

/**
 * Accessor for admin diagnostic page
 */
export function getDiagnosticLogs(): DiagnosticLogEntry[] {
  return [...memoryLogs].reverse();
}

export function getUsageMetrics(): UsageMetric[] {
  return Object.values(memoryMetrics);
}

export function clearDiagnosticLogs(): void {
  memoryLogs = [];
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(STORAGE_KEY_LOGS);
    }
  } catch {
    // ignore
  }
}

/**
 * In-memory sliding-window rate tracking for client-side abuse / traffic burst detection.
 */
interface RateWindow {
  timestamps: number[];
  label: string;
}

const rateTracker: Record<string, RateWindow> = {};

export interface AbuseCheckResult {
  isExcessive: boolean;
  count: number;
  threshold: number;
  windowSeconds: number;
}

export interface RateMonitorEntry {
  actionKey: string;
  label: string;
  activeCount: number;
  threshold: number;
  windowSeconds: number;
  isFlagged: boolean;
}

/**
 * Tracks rapid client bursts (e.g. repeated inquiry submissions, rapid auth attempts, spam clicks).
 * If threshold is exceeded within the sliding window, logs a diagnostic abuse warning.
 */
export function checkAndTrackRate(
  actionKey: string,
  options: {
    maxAllowed?: number;
    windowSeconds?: number;
    logWarningOnExcess?: boolean;
    label?: string;
  } = {}
): AbuseCheckResult {
  const maxAllowed = options.maxAllowed ?? 8;
  const windowSeconds = options.windowSeconds ?? 60;
  const label = options.label || actionKey;
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (!rateTracker[actionKey]) {
    rateTracker[actionKey] = { timestamps: [], label };
  } else {
    rateTracker[actionKey].label = label;
  }

  // Filter out expired timestamps
  rateTracker[actionKey].timestamps = rateTracker[actionKey].timestamps.filter(
    (t) => now - t < windowMs
  );

  rateTracker[actionKey].timestamps.push(now);
  const currentCount = rateTracker[actionKey].timestamps.length;
  const isExcessive = currentCount > maxAllowed;

  if (isExcessive) {
    trackUsageMetric(`abuse_burst_${actionKey}`);
    if (options.logWarningOnExcess !== false) {
      logDiagnosticEvent(
        'abuse',
        `High activity detected: ${label}`,
        'warn',
        `Triggered ${currentCount} operations within ${windowSeconds}s window (limit: ${maxAllowed})`,
        { actionKey, count: currentCount, limit: maxAllowed, windowSeconds }
      );
    }
  }

  return {
    isExcessive,
    count: currentCount,
    threshold: maxAllowed,
    windowSeconds,
  };
}

/**
 * Returns current snapshot of monitored actions for admin diagnostic display.
 */
export function getRateMonitoringStatus(): RateMonitorEntry[] {
  const now = Date.now();
  const results: RateMonitorEntry[] = [];

  for (const [key, windowData] of Object.entries(rateTracker)) {
    // 60-second default window for status inspection
    const active = windowData.timestamps.filter((t) => now - t < 60000);
    results.push({
      actionKey: key,
      label: windowData.label,
      activeCount: active.length,
      threshold: 8,
      windowSeconds: 60,
      isFlagged: active.length > 8,
    });
  }

  return results;
}

/**
 * Global unhandled error and rejection listeners.
 * Ensures unexpected runtime exceptions are safely logged to telemetry
 * without displaying unhandled crashes to beta users.
 */
let globalErrorMonitoringInitialized = false;

export function initGlobalErrorMonitoring(): void {
  if (globalErrorMonitoringInitialized || typeof window === 'undefined') return;
  globalErrorMonitoringInitialized = true;

  window.addEventListener('error', (event: ErrorEvent) => {
    const message = event.message || 'Unknown runtime error';
    // Ignore harmless noise from ResizeObserver and cross-origin frame notifications
    if (
      message.includes('ResizeObserver') ||
      message.includes('Script error.') ||
      message.includes('ResizeObserver loop completed')
    ) {
      return;
    }

    logDiagnosticEvent('system', 'Unexpected Runtime Error', 'error', event.error || message, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
    trackUsageMetric('runtime_error_window');
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    event.preventDefault();
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : JSON.stringify(reason || '');
    if (
      msg.includes('ResizeObserver') ||
      msg.includes('WebSocket') ||
      msg.includes('AbortError') ||
      msg.includes('PROXY_GENERATION_DISABLED') ||
      msg.includes('vite')
    ) {
      return;
    }

    logDiagnosticEvent('system', 'Unhandled Promise Rejection', 'info', reason, {
      reasonType: typeof reason,
    });
    trackUsageMetric('unhandled_promise_rejection');
  });
}
