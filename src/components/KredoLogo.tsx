import React, { useId } from 'react';

export interface KredoMarkProps {
  size?: number;
  className?: string;
  tone?: 'brand' | 'monochrome' | 'debossed';
}

export const KREDO_MARK_PATHS = {
  obsidian: [
    'M27 5 L8 24 L8 38 L35.4 65.4 L43.3 57.5 L19.2 33.4 L19.2 28.6 L27 20.8 Z',
    'M65 5 L92 5 L80.8 16.2 L69.6 16.2 L38.5 47.3 L30.6 39.4 Z',
    'M80.8 25.4 L80.8 41.2 L27 95 L8 76 L8 62 L17.2 52.8 L25.1 60.7 L19.2 66.6 L19.2 71.4 L27 79.2 Z',
    'M65 95 L48.7 78.7 L56.6 70.8 L69.6 83.8 L80.8 83.8 L92 95 Z',
  ],
  emerald: [
    'M27 5 L43.3 21.3 L35.4 29.2 L27 20.8 Z',
    'M92 5 L92 30 L80.8 41.2 L80.8 16.2 Z',
    'M56.6 34.6 L61.4 39.4 L53.5 47.3 L48.7 42.5 Z',
    'M74.7 52.7 L92 70 L92 95 L80.8 83.8 L80.8 74.6 L66.8 60.6 Z',
  ],
} as const;

export function KredoMarkGeometry({
  tone = 'brand',
}: {
  tone?: 'brand' | 'monochrome' | 'debossed';
}) {
  const primaryFill =
    tone === 'monochrome'
      ? 'currentColor'
      : tone === 'debossed'
      ? '#C7C1B5'
      : '#111214';
  const accentFill =
    tone === 'monochrome'
      ? 'currentColor'
      : tone === 'debossed'
      ? '#B4BBAE'
      : '#0E6B4B';

  return (
    <>
      {KREDO_MARK_PATHS.obsidian.map((d, idx) => (
        <path key={`obs-${idx}`} d={d} fill={primaryFill} />
      ))}
      {KREDO_MARK_PATHS.emerald.map((d, idx) => (
        <path key={`em-${idx}`} d={d} fill={accentFill} />
      ))}
    </>
  );
}

export function KredoMark({ size = 32, className = '', tone = 'brand' }: KredoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <KredoMarkGeometry tone={tone} />
    </svg>
  );
}

export interface KredoLogoProps {
  variant?: 'horizontal' | 'stacked';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  showWordmark?: boolean;
  onClick?: () => void;
  className?: string;
}

export function KredoLogo({
  variant = 'horizontal',
  size = 'md',
  showTagline = false,
  showWordmark = true,
  onClick,
  className = '',
}: KredoLogoProps) {
  const markSize =
    variant === 'stacked'
      ? size === 'sm'
        ? 38
        : size === 'lg'
        ? 58
        : 46
      : size === 'sm'
      ? 26
      : size === 'lg'
      ? 38
      : 30;

  const wordmarkClass =
    variant === 'stacked'
      ? size === 'sm'
        ? 'text-[22px]'
        : size === 'lg'
        ? 'text-[36px]'
        : 'text-[28px]'
      : size === 'sm'
      ? 'text-[19px]'
      : size === 'lg'
      ? 'text-[30px]'
      : 'text-[23px]';

  const content =
    variant === 'stacked' ? (
      <span
        className={`inline-flex flex-col items-center justify-center text-center select-none ${className}`}
      >
        <KredoMark size={markSize} />
        {showWordmark && (
          <span
            className={`mt-2.5 font-serif tracking-[-0.02em] text-[#111214] leading-none ${wordmarkClass}`}
          >
            Kredo
          </span>
        )}
        {showTagline && (
          <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#686A70]">
            Assay Verified
          </span>
        )}
      </span>
    ) : (
      <span
        className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none ${className}`}
      >
        <KredoMark size={markSize} />
        {showWordmark && (
          <span className="inline-flex flex-col">
            <span
              className={`font-serif tracking-[-0.02em] text-[#111214] leading-none ${wordmarkClass}`}
            >
              Kredo
            </span>
            {showTagline && (
              <span className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#686A70] leading-none">
                Assay Verified
              </span>
            )}
          </span>
        )}
      </span>
    );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Kredo home"
        className="inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111214] rounded-[10px]"
      >
        {content}
      </button>
    );
  }

  return content;
}

export interface KredoHallmarkProps {
  size?: number;
  verified?: boolean;
  label?: string;
  className?: string;
}

export function KredoHallmark({
  size = 64,
  verified = true,
  label = 'KREDO ASSAY OFFICE · VERIFIED LIVE',
  className = '',
}: KredoHallmarkProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const topArcId = `kredo-hallmark-top-${rawId}`;
  const bottomArcId = `kredo-hallmark-bot-${rawId}`;

  const outerRing = verified ? '#C8C2B4' : '#DDD7CA';
  const innerRing = verified ? '#DFDAD0' : '#EAE5DA';
  const textFill = verified ? '#5C5E63' : '#8C8980';
  const centerFill = verified ? '#FAF8F5' : '#F6F3ED';
  const centerEdge = verified ? '#CFC9BC' : '#E5E0D5';
  const dotFill = verified ? '#0E6B4B' : '#B5B0A4';

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <path id={topArcId} d="M 16.5,50 A 33.5,33.5 0 0,1 83.5,50" />
          <path id={bottomArcId} d="M 12.5,50.5 A 37.5,37.5 0 0,0 87.5,50.5" />
        </defs>

        {/* Porcelain coin base & double hairline rings matching Panel 03 */}
        <circle cx="50" cy="50" r="47.5" fill="#FAF8F5" stroke={outerRing} strokeWidth="1.25" />
        <circle cx="50" cy="50" r="44" stroke={innerRing} strokeWidth="0.9" />
        <circle cx="50" cy="50" r="24.5" fill={centerFill} stroke={centerEdge} strokeWidth="1" />
        <circle cx="50" cy="50" r="22" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.85" />

        {/* Two side assay registration dots */}
        <circle cx="14" cy="50" r="1.8" fill={dotFill} />
        <circle cx="86" cy="50" r="1.8" fill={dotFill} />

        {/* Curved KREDO / VERIFIED (or PENDING) hallmark engraving */}
        <text
          fill={textFill}
          fontSize="8.2"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="600"
          letterSpacing="2.2"
        >
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            KREDO
          </textPath>
        </text>
        <text
          fill={verified ? '#0E6B4B' : textFill}
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
          letterSpacing="1.8"
        >
          <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
            {verified ? 'VERIFIED' : 'PENDING'}
          </textPath>
        </text>

        {/* Centered Kredo Cipher Mark inside medallion */}
        <g transform="translate(33, 33) scale(0.34)">
          <KredoMarkGeometry tone={verified ? 'brand' : 'debossed'} />
        </g>
      </svg>
    </span>
  );
}
