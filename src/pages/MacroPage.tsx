import { useEffect, useState } from 'react';
import { Globe, ExternalLink, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useTheme } from '@/context/ThemeContext';
import { Card, SectionTitle, Badge, Skeleton, ErrorBanner } from '@/components/ui';
import { TickRing } from '@/components/BrandMotifs';
import { Reveal } from '@/components/Reveal';
import { getAllMacro, deriveRegime, type MacroRegime } from '@/lib/api';
import { fmtNum, fmtDate } from '@/lib/format';
import type { MacroSeries } from '@/types';

export function MacroPage() {
  const [series, setSeries] = useState<MacroSeries[] | undefined>(undefined);
  const [regime, setRegime] = useState<MacroRegime | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAllMacro()
      .then((s) => {
        if (cancelled) return;
        setSeries(s);
        setRegime(deriveRegime(s));
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load macro data right now — try again in a moment.");
      });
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
          <div className="inline-flex items-center gap-2 text-bull mb-3">
            <Globe className="w-6 h-6" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h1 className="font-sans font-bold text-3xl text-ink">Macro regime</h1>
        </Reveal>
        <Reveal delay={160}>
          <p className="text-ink-muted mt-3 max-w-2xl mx-auto">
            A plain-language read on the US economy, backed by Federal Reserve data. Every claim links to its source.
          </p>
        </Reveal>
      </header>

      {error && <ErrorBanner message={error} />}

      {/* Regime label */}
      {regime ? (
        <Reveal>
          <Card className="p-6">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="shrink-0">
              {regime.tone === 'bull' ? (
                <TrendingUp className="w-8 h-8 text-bull" aria-hidden />
              ) : regime.tone === 'bear' ? (
                <TrendingDown className="w-8 h-8 text-bear" aria-hidden />
              ) : (
                <Minus className="w-8 h-8 text-neutral" aria-hidden />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="mb-2">
                <Badge tone={regime.tone}>{regime.label}</Badge>
              </div>
              <p className="text-ink leading-relaxed">{regime.summary}</p>
            </div>
          </div>
        </Card>
        </Reveal>
      ) : !error ? (
        <Skeleton className="h-32" />
      ) : null}

      {/* Series cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {series === undefined
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64" />)
          : series.map((s, i) => (
              <Reveal key={s.id} delay={i * 100}>
                <MacroSeriesCard series={s} />
              </Reveal>
            ))}
      </div>

      {/* Sources */}
      {series && series.length > 0 && (
        <Reveal>
          <Card className="p-5">
          <SectionTitle sub="Every macro claim above is derived from these public FRED series. Click through to verify.">
            Sources
          </SectionTitle>
          <ul className="space-y-2">
            {series.map((s) => (
              <li key={s.id}>
                <a
                  href={s.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-data text-ink hover:text-bull transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                  {s.label} — FRED series {s.id}
                </a>
              </li>
            ))}
          </ul>
        </Card>
        </Reveal>
      )}
    </div>
  );
}

function MacroSeriesCard({ series }: { series: MacroSeries }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const grid = isDark ? '#24393D' : '#E4DDD1';
  const text = isDark ? '#8AA0A0' : '#6B7573';
  const line = isDark ? '#D3AD6B' : '#B98A3E';
  const tooltipBg = isDark ? '#16262B' : '#FFFFFF';
  const tooltipBorder = isDark ? '#24393D' : '#E4DDD1';

  const chartData = [...series.observations].reverse().map((o) => ({
    date: o.date,
    value: o.value,
  }));

  const displayValue =
    series.unit === '%'
      ? `${fmtNum(series.value, 2)}%`
      : series.unit === 'index'
      ? fmtNum(series.value, 1)
      : fmtNum(series.value, 2);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-sans font-semibold text-ink text-sm">{series.label}</h3>
      </div>
      <div className="font-data font-bold text-2xl text-ink mt-1">{displayValue}</div>
      <div className="text-xs text-ink-muted font-data mt-0.5">
        Latest: {series.observations.find((o) => o.value != null)?.date ?? '—'}
      </div>
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
            <XAxis dataKey="date" stroke={text} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => fmtDate(v).slice(0, 6)} />
            <YAxis stroke={text} fontSize={10} tickLine={false} axisLine={false} width={36} />
            <Tooltip
              contentStyle={{
                background: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: 8,
                fontSize: 11,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
              }}
              labelStyle={{ color: text }}
              itemStyle={{ color: line }}
              formatter={(v) => [fmtNum(Number(v), 2), series.label]}
              labelFormatter={(l) => fmtDate(l as string)}
            />
            <Line type="monotone" dataKey="value" stroke={line} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3">
        <a
          href={series.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-data text-ink-muted hover:text-bull transition-colors"
        >
          <ExternalLink className="w-3 h-3" aria-hidden />
          Source: FRED {series.id}
        </a>
      </div>
    </Card>
  );
}
