import type { AnnualDatum, FactorScores, Quote } from '@/types';

// Sample factor scores derived from available data with a clear "sample data" caveat.
// These are illustrative heuristics, not production factor models.
export function computeFactorScores(
  series: AnnualDatum[],
  quote: Quote | null
): FactorScores {
  const latest = series[series.length - 1];
  const prev = series[series.length - 2];

  // Momentum: price change % if available, else earnings growth
  let momentum = 50;
  if (quote?.dp != null) {
    momentum = clamp(50 + quote.dp * 2, 0, 100);
  } else if (latest?.netIncome != null && prev?.netIncome != null && prev.netIncome !== 0) {
    const eg = ((latest.netIncome - prev.netIncome) / Math.abs(prev.netIncome)) * 100;
    momentum = clamp(50 + eg, 0, 100);
  }

  // Value: inverse of P/E proxy using earnings yield (EPS/price)
  let value = 50;
  if (latest?.eps != null && quote?.c && quote.c > 0) {
    const earningsYield = (latest.eps / quote.c) * 100;
    value = clamp(earningsYield * 4, 0, 100);
  }

  // Quality: ROE + margin stability
  let quality = 50;
  if (latest?.roe != null) {
    quality = clamp(latest.roe * 2.5, 0, 100);
  }

  // Low volatility: inverse of day range vs price
  let lowVolatility = 50;
  if (quote?.h != null && quote?.l != null && quote?.c && quote.c > 0) {
    const rangePct = ((quote.h - quote.l) / quote.c) * 100;
    lowVolatility = clamp(100 - rangePct * 8, 0, 100);
  }

  const composite = Math.round((momentum + value + quality + lowVolatility) / 4);

  return {
    momentum: Math.round(momentum),
    value: Math.round(value),
    quality: Math.round(quality),
    lowVolatility: Math.round(lowVolatility),
    composite,
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
