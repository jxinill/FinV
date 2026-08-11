import { useEffect, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';

/**
 * Animated film-grain overlay — same technique as the entrance screen.
 * Subtle shifting noise via SVG fractal turbulence. Respects reduced-motion.
 * Recolored per theme: overlay blend on dark, soft-light on light.
 */
export function GrainOverlay() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{
        zIndex: 50,
        opacity: isDark ? 0.06 : 0.05,
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'repeat',
        animation: reducedMotion ? 'none' : 'finverse-grain 0.8s steps(4) infinite',
        mixBlendMode: isDark ? 'screen' : 'multiply',
      }}
      aria-hidden="true"
    />
  );
}

/**
 * Rotating tick-mark ring — the entrance screen's signature motif,
 * reusable as a decorative or loading element.
 *
 * @param size  pixel diameter
 * @param speed animation duration in seconds (default 80s like entrance)
 * @param opacity overall opacity (default 0.15 for decorative use)
 * @param spin  whether to rotate (default true; false for static decorative)
 */
export function TickRing({
  size = 48,
  speed = 80,
  opacity = 0.15,
  spin = true,
}: {
  size?: number;
  speed?: number;
  opacity?: number;
  spin?: boolean;
}) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
  }, []);

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = (i / 60) * 360;
    const isMajor = i % 5 === 0;
    return { angle, isMajor };
  });

  const shouldSpin = spin && !reducedMotion;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      style={{
        opacity,
        animation: shouldSpin ? `finverse-ring-spin ${speed}s linear infinite` : 'none',
      }}
      aria-hidden="true"
    >
      {ticks.map((tick, i) => {
        const rad = (tick.angle * Math.PI) / 180;
        const cx = 100;
        const cy = 100;
        const outerR = 96;
        const innerR = tick.isMajor ? 86 : 90;
        return (
          <line
            key={i}
            x1={cx + Math.cos(rad) * innerR}
            y1={cy + Math.sin(rad) * innerR}
            x2={cx + Math.cos(rad) * outerR}
            y2={cy + Math.sin(rad) * outerR}
            stroke={tick.isMajor ? 'rgb(var(--neutral))' : 'rgb(var(--ink-muted))'}
            strokeWidth={tick.isMajor ? 1.5 : 0.5}
            opacity={tick.isMajor ? 0.7 : 0.35}
          />
        );
      })}
    </svg>
  );
}

/**
 * Branded loading spinner using the tick ring motif.
 * Replaces generic pulse skeletons with the rotating ring.
 */
export function RingLoader({ size = 48 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center" style={{ minHeight: size + 16 }}>
      <TickRing size={size} speed={3} opacity={0.4} spin />
    </div>
  );
}
