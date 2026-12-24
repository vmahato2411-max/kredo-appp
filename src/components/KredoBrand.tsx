import React from 'react';
import { PlatformKind } from '../types/kredo';

export function PlatformIcon({
  platform,
  size = 18,
  className = 'text-[#111214]',
}: {
  platform: PlatformKind;
  size?: number;
  className?: string;
}) {
  if (platform === 'youtube') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M21.58 7.19C21.35 6.33 20.67 5.65 19.81 5.42C18.25 5 12 5 12 5C12 5 5.75 5 4.19 5.42C3.33 5.65 2.65 6.33 2.42 7.19C2 8.75 2 12 2 12C2 12 2 15.25 2.42 16.81C2.65 17.67 3.33 18.35 4.19 18.58C5.75 19 12 19 12 19C12 19 18.25 19 19.81 18.58C20.67 18.35 21.35 17.67 21.58 16.81C22 15.25 22 12 22 12C22 12 22 8.75 21.58 7.19Z"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path d="M10 15L15 12L10 9V15Z" fill="currentColor" />
      </svg>
    );
  }

  if (platform === 'instagram') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M18.5 6.5C17.2 5.9 15.8 5.5 14.3 5.2L13.8 6.3C12.6 6.1 11.4 6.1 10.2 6.3L9.7 5.2C8.2 5.5 6.8 5.9 5.5 6.5C3.5 9.5 2.9 12.4 3.2 15.3C4.8 16.5 6.4 17.2 8 17.7L8.9 16.4C8.1 16.1 7.4 15.7 6.8 15.2M17.2 15.2C16.6 15.7 15.9 16.1 15.1 16.4L16 17.7C17.6 17.2 19.2 16.5 20.8 15.3C21.1 12.4 20.5 9.5 18.5 6.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.2" cy="12" r="1.2" fill="currentColor" />
      <circle cx="14.8" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function KredoQrCode({ label }: { label: string }) {
  return (
    <div
      className="w-16 h-16 p-1.5 rounded-[8px] bg-[#FFFFFF] border border-[#E6E2D8] shrink-0 flex items-center justify-center"
      aria-label={label}
    >
      <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="7" height="7" stroke="#111214" strokeWidth="2" />
        <rect x="4.5" y="4.5" width="2" height="2" fill="#111214" />
        <rect x="15" y="2" width="7" height="7" stroke="#111214" strokeWidth="2" />
        <rect x="17.5" y="4.5" width="2" height="2" fill="#111214" />
        <rect x="2" y="15" width="7" height="7" stroke="#111214" strokeWidth="2" />
        <rect x="4.5" y="17.5" width="2" height="2" fill="#111214" />
        <rect x="11" y="3" width="2" height="2" fill="#111214" />
        <rect x="11" y="7" width="2" height="4" fill="#111214" />
        <rect x="3" y="11" width="4" height="2" fill="#111214" />
        <rect x="9" y="11" width="4" height="2" fill="#111214" />
        <rect x="15" y="11" width="2" height="2" fill="#111214" />
        <rect x="19" y="11" width="3" height="2" fill="#111214" />
        <rect x="11" y="15" width="2" height="2" fill="#111214" />
        <rect x="15" y="15" width="3" height="3" fill="#111214" />
        <rect x="20" y="15" width="2" height="4" fill="#111214" />
        <rect x="11" y="19" width="4" height="3" fill="#111214" />
        <rect x="17" y="20" width="5" height="2" fill="#111214" />
      </svg>
    </div>
  );
}
