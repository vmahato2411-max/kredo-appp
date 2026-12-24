import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useOnceInView<T extends HTMLElement>(
  immediate = false,
  rootMargin = '0px 0px -8% 0px'
): { ref: React.RefObject<T | null>; inView: boolean; reducedMotion: boolean } {
  const ref = useRef<T | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [inView, setInView] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setInView(true);
      return;
    }

    if (immediate) {
      const raf = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, reducedMotion, rootMargin]);

  return { ref, inView: reducedMotion || inView, reducedMotion };
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

interface OdometerNumberProps {
  value: string;
  className?: string;
  immediate?: boolean;
  durationMs?: number;
  delayMs?: number;
}

export function OdometerNumber({
  value,
  className = '',
  immediate = false,
  durationMs = 1050,
  delayMs = 0,
}: OdometerNumberProps) {
  const { ref, inView, reducedMotion } = useOnceInView<HTMLSpanElement>(immediate);
  const chars = useMemo(() => Array.from(String(value || '—')), [value]);

  let digitOrdinal = 0;

  return (
    <span
      ref={ref}
      aria-label={value}
      className={`inline-flex items-baseline font-mono tabular-nums leading-none ${className}`}
    >
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {chars.map((char, idx) => {
          const isDigit = char >= '0' && char <= '9';
          if (!isDigit) {
            return (
              <span key={`sym-${idx}-${char}`} className="inline-block leading-[1.12]">
                {char}
              </span>
            );
          }

          const targetDigit = Number(char);
          const stagger = Math.min(280, digitOrdinal * 45) + delayMs;
          digitOrdinal += 1;

          return (
            <span
              key={`dig-${idx}`}
              className="relative inline-block overflow-hidden h-[1.12em] leading-[1.12em] align-baseline"
            >
              <span
                className="flex flex-col will-change-transform"
                style={{
                  transform: inView ? `translate3d(0, -${targetDigit * 10}%, 0)` : 'translate3d(0, 0%, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `transform ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) ${stagger}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.12em] leading-[1.12em] text-center">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
  as?: 'div' | 'section' | 'article';
  id?: string;
  ariaLabel?: string;
}

export function RevealSection({
  children,
  className = '',
  delayMs = 0,
  immediate = false,
  as = 'div',
  id,
  ariaLabel,
}: RevealSectionProps) {
  const { ref, inView, reducedMotion } = useOnceInView<HTMLDivElement>(immediate);
  const Tag = as;

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      id={id}
      aria-label={ariaLabel}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, 16px, 0)',
        transition: reducedMotion
          ? 'none'
          : `opacity 640ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 680ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
        willChange: reducedMotion ? undefined : 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  );
}

interface AnimatedBarProps {
  percentage: number;
  active?: boolean;
  delayMs?: number;
  className?: string;
  trackClassName?: string;
  label?: string;
}

export function AnimatedBar({
  percentage,
  active = false,
  delayMs = 0,
  className = '',
  trackClassName = 'h-2 rounded-full bg-[#EFECE5]',
  label,
}: AnimatedBarProps) {
  const { ref, inView, reducedMotion } = useOnceInView<HTMLDivElement>(false);
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percentage) ? percentage : 0));

  return (
    <div
      ref={ref}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(clamped) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      className={`w-full overflow-hidden ${trackClassName} ${className}`}
    >
      <div
        className={`h-full rounded-full origin-left ${
          active ? 'bg-[#0E6B4B]' : 'bg-[#9E9B91]'
        }`}
        style={{
          width: `${clamped}%`,
          transform: inView ? 'scaleX(1)' : 'scaleX(0)',
          transition: reducedMotion
            ? 'none'
            : `transform 920ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
          willChange: reducedMotion ? undefined : 'transform',
        }}
      />
    </div>
  );
}

export interface DonutSegment {
  label: string;
  percentage: number;
}

interface AnimatedDonutProps {
  segments: DonutSegment[];
  centerLabel?: string;
  centerValue?: string;
}

const DONUT_COLORS = ['#0E6B4B', '#111214', '#8C8E94', '#D4CEC2'];

export function AnimatedDonut({
  segments,
  centerLabel = 'AUDIENCE',
  centerValue,
}: AnimatedDonutProps) {
  const { ref, inView, reducedMotion } = useOnceInView<HTMLDivElement>(false);
  const cleanSegments = useMemo(() => {
    const valid = segments
      .map((s) => ({
        label: s.label,
        percentage: Math.max(0, Number(s.percentage) || 0),
      }))
      .filter((s) => s.percentage > 0);
    const total = valid.reduce((sum, s) => sum + s.percentage, 0) || 1;
    return valid.map((s, idx) => ({
      ...s,
      normalized: (s.percentage / total) * 100,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));
  }, [segments]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const computedArcs = cleanSegments.map((seg, idx) => {
    const segLength = (seg.normalized / 100) * circumference;
    const gap = cleanSegments.length > 1 ? 3.5 : 0;
    const visibleLength = Math.max(0, segLength - gap);
    const offset = -(cumulativePct / 100) * circumference;
    cumulativePct += seg.normalized;
    return {
      ...seg,
      visibleLength,
      offset,
      delay: idx * 90,
    };
  });

  const lead = cleanSegments[0];

  return (
    <div ref={ref} className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-center gap-5">
      <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#EFECE5"
            strokeWidth="12"
          />
          {computedArcs.map((arc) => (
            <circle
              key={arc.label}
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth="12"
              strokeLinecap="butt"
              strokeDasharray={`${arc.visibleLength} ${circumference}`}
              strokeDashoffset={inView ? arc.offset : circumference}
              style={{
                transition: reducedMotion
                  ? 'none'
                  : `stroke-dashoffset 1000ms cubic-bezier(0.16, 1, 0.3, 1) ${arc.delay}ms`,
              }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#686A70]">
            {centerLabel}
          </span>
          <span className="font-mono text-[18px] font-bold text-[#111214] tabular-nums">
            {centerValue || (lead ? `${Math.round(lead.percentage)}%` : '—')}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col gap-2.5 min-w-0">
        {cleanSegments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2 text-[13px]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span className="font-body text-[#5C5E63] truncate">{seg.label}</span>
            </div>
            <span className="font-mono font-semibold text-[#111214] tabular-nums shrink-0">
              {seg.percentage}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface GrowthPoint {
  label: string;
  value: number;
  formattedValue?: string;
}

interface AnimatedGrowthChartProps {
  points: GrowthPoint[];
  height?: number;
}

export function AnimatedGrowthChart({ points, height = 220 }: AnimatedGrowthChartProps) {
  const { ref, inView, reducedMotion } = useOnceInView<HTMLDivElement>(false);
  const gradientId = useId();

  const geometry = useMemo(() => {
    if (points.length < 2) return null;
    const width = 760;
    const padX = 20;
    const padTop = 22;
    const padBottom = 34;
    const chartH = height - padTop - padBottom;
    const chartW = width - padX * 2;

    const values = points.map((p) => p.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = Math.max(1, maxVal - minVal);
    const paddedMin = minVal - range * 0.12;
    const paddedMax = maxVal + range * 0.1;
    const span = Math.max(1, paddedMax - paddedMin);

    const coords = points.map((p, idx) => {
      const x = padX + (idx / Math.max(1, points.length - 1)) * chartW;
      const y = padTop + chartH - ((p.value - paddedMin) / span) * chartH;
      return { x, y, ...p };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const baselineY = padTop + chartH;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(
      1
    )} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

    let pathLength = 0;
    for (let i = 1; i < coords.length; i += 1) {
      const dx = coords[i].x - coords[i - 1].x;
      const dy = coords[i].y - coords[i - 1].y;
      pathLength += Math.hypot(dx, dy);
    }

    return {
      width,
      height,
      padX,
      padTop,
      baselineY,
      coords,
      linePath,
      areaPath,
      pathLength: Math.ceil(pathLength + 24),
    };
  }, [points, height]);

  if (!geometry) return null;

  const lastPt = geometry.coords[geometry.coords.length - 1];

  return (
    <div ref={ref} className="w-full">
      <svg
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Audience growth trajectory chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0E6B4B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0E6B4B" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = geometry.padTop + (geometry.baselineY - geometry.padTop) * step;
          return (
            <line
              key={step}
              x1={geometry.padX}
              y1={y}
              x2={geometry.width - geometry.padX}
              y2={y}
              stroke="#E6E2D8"
              strokeDasharray="3 4"
            />
          );
        })}

        <path
          d={geometry.areaPath}
          fill={`url(#${gradientId})`}
          style={{
            opacity: inView ? 1 : 0,
            transition: reducedMotion ? 'none' : 'opacity 900ms cubic-bezier(0.16, 1, 0.3, 1) 180ms',
          }}
        />

        <path
          d={geometry.linePath}
          fill="none"
          stroke="#0E6B4B"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={geometry.pathLength}
          strokeDashoffset={inView ? 0 : geometry.pathLength}
          style={{
            transition: reducedMotion
              ? 'none'
              : 'stroke-dashoffset 1200ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />

        <g
          style={{
            opacity: inView ? 1 : 0,
            transition: reducedMotion ? 'none' : 'opacity 400ms ease 820ms',
          }}
        >
          <circle cx={lastPt.x} cy={lastPt.y} r="9" fill="#0E6B4B" fillOpacity="0.14" />
          <circle cx={lastPt.x} cy={lastPt.y} r="4.5" fill="#0E6B4B" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>

        {geometry.coords.map((pt, idx) => {
          const showLabel =
            geometry.coords.length <= 7 ||
            idx === 0 ||
            idx === geometry.coords.length - 1 ||
            idx % Math.ceil(geometry.coords.length / 5) === 0;
          if (!showLabel) return null;
          return (
            <text
              key={`${pt.label}-${idx}`}
              x={pt.x}
              y={geometry.height - 8}
              textAnchor={idx === 0 ? 'start' : idx === geometry.coords.length - 1 ? 'end' : 'middle'}
              fill="#686A70"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {pt.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
