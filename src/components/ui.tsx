import { TrendingUp, TrendingDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { RingLoader } from '@/components/BrandMotifs';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`surface rounded-card shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  sub,
}: {
  children: ReactNode;
  sub?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="font-sans font-semibold text-lg text-ink">{children}</h2>
      {sub && <p className="text-sm text-ink-muted mt-0.5">{sub}</p>}
    </div>
  );
}

export function Badge({
  tone,
  children,
}: {
  tone: 'bull' | 'bear' | 'neutral';
  children: ReactNode;
}) {
  const colors = {
    bull: 'text-bull border-bull/40 bg-bull/10',
    bear: 'text-bear border-bear/40 bg-bear/10',
    neutral: 'text-neutral border-neutral/40 bg-neutral/10',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${colors[tone]}`}
    >
      {tone === 'bull' && <TrendingUp className="w-3 h-3" aria-hidden />}
      {tone === 'bear' && <TrendingDown className="w-3 h-3" aria-hidden />}
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded ${className}`}
      style={{ background: 'rgb(var(--line))', opacity: 0.5 }}
      aria-hidden
    />
  );
}

/** Branded full-area loading state using the rotating tick ring motif. */
export function LoadingState({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <RingLoader size={56} />
      {label && (
        <span className="font-data text-xs uppercase tracking-widest text-ink-muted">
          {label}
        </span>
      )}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      className="rounded-card border p-4 text-sm"
      style={{
        borderColor: 'rgb(var(--bear))',
        background: 'color-mix(in srgb, rgb(var(--bear)) 10%, transparent)',
        color: 'rgb(var(--bear))',
      }}
      role="alert"
    >
      {message}
    </div>
  );
}

export function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: ReactNode;
  tone?: 'bull' | 'bear' | 'neutral';
}) {
  const color =
    tone === 'bull'
      ? 'text-bull'
      : tone === 'bear'
      ? 'text-bear'
      : tone === 'neutral'
      ? 'text-neutral'
      : 'text-ink';
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-ink-muted font-data">
        {label}
      </div>
      <div className={`font-data font-medium text-base mt-0.5 ${color}`}>
        {value}
      </div>
    </div>
  );
}
