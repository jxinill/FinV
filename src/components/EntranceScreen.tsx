import { useEffect, useState, useCallback, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

const SESSION_KEY = 'finverse-entered';

export function EntranceScreen({ onEnter }: { onEnter: () => void }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [exiting, setExiting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const ringRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const handleEnter = useCallback(() => {
    if (exiting) return;
    sessionStorage.setItem(SESSION_KEY, '1');
    if (reducedMotion) {
      onEnter();
      return;
    }
    setExiting(true);
    setTimeout(onEnter, 700);
  }, [exiting, onEnter, reducedMotion]);

  // Generate tick mark positions around a circle
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = (i / 60) * 360;
    const isMajor = i % 5 === 0;
    return { angle, isMajor };
  });

  return (
    <div
      onClick={handleEnter}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleEnter();
        }
      }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center cursor-pointer select-none"
      style={{
        background: 'rgb(var(--bg))',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.08)' : 'scale(1)',
        transition: reducedMotion
          ? 'opacity 0.2s ease'
          : 'opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1), transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden',
      }}
    >
      {/* Grain overlay */}
      {!reducedMotion && <GrainOverlay isDark={isDark} />}

      {/* Logo — top center */}
      <div
        className="absolute top-6 left-1/2 -translate-x-1/2"
        style={{ opacity: exiting ? 0 : 1, transition: 'opacity 0.4s ease' }}
      >
        <div className="flex items-center gap-2">
          <svg width={28} height={28} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect width="64" height="64" rx="12" style={{ fill: 'rgb(var(--surface))' }} />
            <path d="M14 18h22v6H20v8h12v6H20v14h-6z" style={{ fill: 'rgb(var(--bull))' }} />
            <path d="M40 46V18h6v28z" style={{ fill: 'rgb(var(--bear))' }} />
            <path d="M40 30l8-6 4 4-12 9z" style={{ fill: 'rgb(var(--bull))' }} />
            <path d="M40 38l8 6 4-4-12-9z" style={{ fill: 'rgb(var(--bear))' }} />
          </svg>
          <div className="font-sans font-bold text-sm text-ink tracking-tight">
            Fin<span className="text-bull">Verse</span>
          </div>
        </div>
      </div>

      {/* Center: rotating tick ring + bull/bear icon */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: 'min(70vw, 280px)',
          height: 'min(70vw, 280px)',
          opacity: exiting ? 0 : 1,
          transform: exiting ? 'scale(1.3)' : 'scale(1)',
          transition: reducedMotion
            ? 'opacity 0.2s ease'
            : 'opacity 0.6s ease, transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Rotating tick ring */}
        <svg
          ref={ringRef}
          viewBox="0 0 200 200"
          className="absolute inset-0 w-full h-full"
          style={{
            animation: reducedMotion ? 'none' : 'finverse-ring-spin 80s linear infinite',
          }}
          aria-hidden="true"
        >
          {ticks.map((tick, i) => {
            const rad = (tick.angle * Math.PI) / 180;
            const cx = 100;
            const cy = 100;
            const outerR = 96;
            const innerR = tick.isMajor ? 86 : 90;
            const x1 = cx + Math.cos(rad) * innerR;
            const y1 = cy + Math.sin(rad) * innerR;
            const x2 = cx + Math.cos(rad) * outerR;
            const y2 = cy + Math.sin(rad) * outerR;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={tick.isMajor ? 'rgb(var(--neutral))' : 'rgb(var(--ink-muted))'}
                strokeWidth={tick.isMajor ? 1.5 : 0.5}
                opacity={tick.isMajor ? 0.7 : 0.35}
              />
            );
          })}
        </svg>

        {/* Inner glow ring */}
        <div
          className="absolute rounded-full"
          style={{
            inset: '18%',
            border: '1px solid rgb(var(--neutral))',
            opacity: 0.15,
            boxShadow: isDark
              ? '0 0 30px rgba(211, 173, 107, 0.08)'
              : '0 0 30px rgba(185, 138, 62, 0.06)',
          }}
        />

        {/* Bull/Bear silhouettes — crossing duel animation */}
        <div className="relative flex items-center justify-center" style={{ width: '60%', height: '60%' }}>
          <img
            src="/52663.png"
            alt=""
            className="absolute"
            style={{
              width: '75%',
              maxWidth: 140,
              filter: isDark ? 'invert(1)' : 'none',
              opacity: 0.55,
              transform: 'translateX(-30%)',
              animation: reducedMotion ? 'none' : 'finverse-bull-pulse 4s ease-in-out infinite',
            }}
          />
          <img
            src="/52664.png"
            alt=""
            className="absolute"
            style={{
              width: '75%',
              maxWidth: 140,
              filter: isDark ? 'invert(1)' : 'none',
              opacity: 0.55,
              transform: 'translateX(30%) scaleX(-1)',
              animation: reducedMotion ? 'none' : 'finverse-bear-pulse 4s ease-in-out infinite',
            }}
          />
        </div>
      </div>

      {/* "CLICK TO ENTER" text */}
      <div
        className="mt-8"
        style={{
          opacity: exiting ? 0 : 1,
          transition: 'opacity 0.4s ease',
        }}
      >
        <span
          className="font-data text-xs uppercase"
          style={{
            color: 'rgb(var(--ink-muted))',
            letterSpacing: '0.35em',
            animation: reducedMotion ? 'none' : 'finverse-text-fade 2.5s ease-in-out infinite',
          }}
        >
          Click to Enter
        </span>
      </div>

      {/* Bottom hint */}
      <div
        className="absolute bottom-6 left-1/2 -translate-x-1/2"
        style={{ opacity: exiting ? 0 : 1, transition: 'opacity 0.4s ease' }}
      >
        <span className="font-data text-[10px]" style={{ color: 'rgb(var(--ink-muted))', opacity: 0.4 }}>
          FinVerse Equity Research
        </span>
      </div>
    </div>
  );
}

function GrainOverlay({ isDark }: { isDark: boolean }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        opacity: isDark ? 0.04 : 0.03,
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'repeat',
        animation: 'finverse-grain 0.8s steps(4) infinite',
        mixBlendMode: 'overlay',
      }}
    />
  );
}

export function hasEntered(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}
