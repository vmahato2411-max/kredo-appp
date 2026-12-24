import React, { useEffect, useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';

export interface EngagementMethodologyTooltipProps {
  basis: 'views' | 'followers';
  postsSampled?: number;
  align?: 'left' | 'right';
  className?: string;
}

export const EngagementMethodologyTooltip: React.FC<EngagementMethodologyTooltipProps> = ({
  basis,
  postsSampled,
  align = 'right',
  className = '',
}) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();

  const open = hovered || pinned || focused;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPinned(false);
        setHovered(false);
        setFocused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPinned(false);
        setHovered(false);
        setFocused(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const sampleWindow =
    typeof postsSampled === 'number' && postsSampled > 0 ? `last ${postsSampled}` : 'latest';

  const copy =
    basis === 'views'
      ? `ER by Views · Total (Likes + Comments) ÷ Total Views across ${sampleWindow} public uploads.`
      : `ER by Followers · Avg (Likes + Comments) ÷ Followers across ${sampleWindow} public posts (excludes private Saves & Shares).`;

  const positionClass = align === 'left' ? 'left-0' : 'right-0';

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          if (pinned) {
            setPinned(false);
            setHovered(false);
            setFocused(false);
          } else {
            setPinned(true);
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
            setFocused(false);
          }
        }}
        aria-label={
          basis === 'views'
            ? 'Engagement Rate by Views methodology'
            : 'Engagement Rate by Followers methodology'
        }
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        className="inline-flex items-center justify-center min-w-[28px] min-h-[28px] -m-1.5 rounded-full text-[#686A70] hover:text-[#0E6B4B] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0E6B4B] transition-colors cursor-pointer"
      >
        <Info className="w-3.5 h-3.5 shrink-0" />
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`absolute bottom-full ${positionClass} mb-2 w-64 max-w-[calc(100vw-2.5rem)] rounded-[12px] bg-[#FFFFFF] border border-[#D4CEC2] p-3 text-[11px] leading-relaxed text-[#111214] shadow-xl z-30 pointer-events-auto text-left normal-case tracking-normal font-sans font-normal`}
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#0E6B4B] font-semibold mb-1">
            Formula
          </p>
          <p className="text-[#5C5E63]">{copy}</p>
        </div>
      )}
    </div>
  );
};

export default EngagementMethodologyTooltip;
