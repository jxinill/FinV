import { Link } from 'react-router-dom';

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 group focus-visible:outline-none"
      aria-label="FinVerse home"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="transition-transform group-hover:scale-105"
      >
        <rect width="64" height="64" rx="12" style={{ fill: 'rgb(var(--surface))' }} />
        <path
          d="M14 18h22v6H20v8h12v6H20v14h-6z"
          style={{ fill: 'rgb(var(--bull))' }}
        />
        <path d="M40 46V18h6v28z" style={{ fill: 'rgb(var(--bear))' }} />
        <path d="M40 30l8-6 4 4-12 9z" style={{ fill: 'rgb(var(--bull))' }} />
        <path d="M40 38l8 6 4-4-12-9z" style={{ fill: 'rgb(var(--bear))' }} />
      </svg>
      <div className="leading-none">
        <div className="font-sans font-bold text-base text-ink tracking-tight">
          Fin<span className="text-bull">Verse</span>
        </div>
        <div className="font-data text-[10px] text-ink-muted tracking-wider uppercase">
          Equity Research
        </div>
      </div>
    </Link>
  );
}
