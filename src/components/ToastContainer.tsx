import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useUi } from '../context/UiContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useUi();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto no-print"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="bg-[#FFFFFF] border border-[#D4CEC2] rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.tone === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-[#0E6B4B] shrink-0" aria-hidden="true" />
            )}
            {toast.tone === 'info' && (
              <Info className="w-4 h-4 text-[#5C5E63] shrink-0" aria-hidden="true" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle className="w-4 h-4 text-[#B42318] shrink-0" aria-hidden="true" />
            )}
            <span className="font-body text-[13px] text-[#111214] leading-snug">
              {toast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#686A70] hover:text-[#111214] p-1 rounded shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
