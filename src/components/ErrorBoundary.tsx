import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          displayDetail = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
        }
      } catch {
        // non-JSON error message
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#111214] flex items-center justify-center p-6">
          <div className="max-w-md w-full assay-card p-6 flex flex-col gap-4">
            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#5C5E63] uppercase">
              CONNECTION OR PERMISSION ERROR
            </span>
            <h1 className="font-serif text-[28px] leading-tight text-[#111214]">
              Unable to complete request
            </h1>
            <p className="font-body text-[14px] text-[#5C5E63] break-words leading-relaxed">
              {displayDetail}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="self-start min-h-[44px] px-4 py-2 rounded-[10px] bg-[#111214] text-[#FAF8F5] font-label text-[13px] font-semibold hover:opacity-90 transition-opacity"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
