import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Info, ArrowRight } from 'lucide-react';
import { Card, SectionTitle, Badge, Skeleton, ErrorBanner } from '@/components/ui';
import { TickRing } from '@/components/BrandMotifs';
import { Reveal } from '@/components/Reveal';
import { getCompanyFacts, buildAnnualSeries, getQuote, lookupByTicker } from '@/lib/api';
import { computeFactorScores } from '@/lib/quant';
import { getLastSearchedTicker } from '@/pages/LearnPage';
import { fmtRatio } from '@/lib/format';
import type { FactorScores } from '@/types';

const FACTORS: { key: keyof FactorScores; label: string; desc: string }[] = [
  { key: 'momentum', label: 'Momentum', desc: 'Recent price or earnings trend — the tendency of winners to keep winning in the short run.' },
  { key: 'value', label: 'Value', desc: 'How cheap the stock is versus its fundamentals — the earnings yield relative to price.' },
  { key: 'quality', label: 'Quality', desc: 'Profitability and stability — measured here via return on equity.' },
  { key: 'lowVolatility', label: 'Low Volatility', desc: 'Smoother price action — the tendency of lower-risk stocks to deliver competitive returns.' },
];

export function QuantPage() {
  const [ticker, setTicker] = useState<string | null>(null);
  const [scores, setScores] = useState<FactorScores | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = getLastSearchedTicker();
    setTicker(t);
    if (!t) {
      setScores(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setError(null);
      try {
        const ref = await lookupByTicker(t);
        if (!ref || cancelled) {
          setScores(null);
          return;
        }
        const [qRes, fRes] = await Promise.allSettled([getQuote(ref.ticker), getCompanyFacts(ref.cik)]);
        if (cancelled) return;
        const quote = qRes.status === 'fulfilled' ? qRes.value : null;
        const series = fRes.status === 'fulfilled' ? buildAnnualSeries(fRes.value) : [];
        setScores(computeFactorScores(series, quote));
      } catch {
        if (!cancelled) setError("Couldn't load factor scores right now — try again in a moment.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <header className="text-center py-4 relative">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 pointer-events-none" style={{ zIndex: 0 }}>
          <TickRing size={120} speed={120} opacity={0.12} />
        </div>
        <Reveal>
          <div className="inline-flex items-center gap-2 text-neutral mb-3">
            <BarChart3 className="w-6 h-6" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h1 className="font-sans font-bold text-3xl text-ink">Quant factor scores</h1>
        </Reveal>
        <Reveal delay={160}>
          <p className="text-ink-muted mt-3 max-w-2xl mx-auto">
            Four classic equity factors, scored 0–100, combined into a composite read on the stock.
          </p>
        </Reveal>
      </header>

      {/* Sample data banner */}
      <Reveal>
        <div
          className="rounded-card border p-4 flex items-start gap-3"
          style={{
            borderColor: 'rgb(var(--neutral))',
            background: 'color-mix(in srgb, rgb(var(--neutral)) 8%, transparent)',
          }}
          role="note"
        >
          <Info className="w-5 h-5 text-neutral shrink-0 mt-0.5" aria-hidden />
          <p className="text-sm text-ink">
            <span className="font-medium">Sample data.</span> These factor scores use illustrative heuristics from available financial and quote data — not a production factor model. Treat them as a teaching tool, not a trading signal.
          </p>
        </div>
      </Reveal>

      {!ticker ? (
        <Card className="p-8 text-center">
          <p className="text-ink-muted mb-4">Search a company on the home page to see its factor scores here.</p>
          <Link to="/" className="inline-flex items-center gap-1.5 text-ink hover:text-bull">
            Search a company <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </Card>
      ) : error ? (
        <ErrorBanner message={error} />
      ) : scores === undefined ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : scores === null ? (
        <Card className="p-6">
          <ErrorBanner message="Not enough data to compute factor scores for this company." />
        </Card>
      ) : (
        <>
          {/* Composite */}
          <Card className="p-6">
            <SectionTitle sub={`Composite score for ${ticker}`}>Composite</SectionTitle>
            <div className="flex items-center gap-4">
              <div className="font-data font-bold text-5xl text-ink">{scores.composite}</div>
              <div className="flex-1">
                <FactorBar value={scores.composite} />
              </div>
              <Badge tone={scores.composite >= 60 ? 'bull' : scores.composite < 40 ? 'bear' : 'neutral'}>
                {scores.composite >= 60 ? 'Strong' : scores.composite < 40 ? 'Weak' : 'Neutral'}
              </Badge>
            </div>
          </Card>

          {/* Individual factors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FACTORS.map((f) => {
              const val = scores[f.key];
              return (
                <Card key={f.key} className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-sans font-semibold text-ink">{f.label}</h3>
                    <span className="font-data font-bold text-2xl text-ink">{val}</span>
                  </div>
                  <FactorBar value={val} />
                  <p className="text-xs text-ink-muted mt-3 leading-relaxed">{f.desc}</p>
                </Card>
              );
            })}
          </div>

          <p className="text-xs text-ink-muted text-center">
            Scores derived from {ticker}'s most recent financials and quote. Educational estimate — not financial advice.
          </p>
        </>
      )}
    </div>
  );
}

function FactorBar({ value }: { value: number }) {
  const tone = value >= 60 ? 'bull' : value < 40 ? 'bear' : 'neutral';
  const color = tone === 'bull' ? 'rgb(var(--bull))' : tone === 'bear' ? 'rgb(var(--bear))' : 'rgb(var(--neutral))';
  return (
    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgb(var(--line))' }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${value}%`, background: color }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}
