// Formatting helpers for financial data
// All monetary formatters accept an optional currency symbol + conversion
// function so they can display in USD/EUR/INR while the underlying data
// stays in USD.

export function fmtCurrency(
  n: number | null | undefined,
  digits = 2,
  symbol = '$',
  convert: (v: number) => number = (v) => v
): string {
  if (n == null || Number.isNaN(n)) return '—';
  const v = convert(n);
  return `${symbol}${v.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export function fmtCompact(
  n: number | null | undefined,
  symbol = '$',
  convert: (v: number) => number = (v) => v
): string {
  if (n == null || Number.isNaN(n)) return '—';
  const v = convert(n);
  if (Math.abs(v) >= 1e12) return `${symbol}${(v / 1e12).toFixed(2)}T`;
  if (Math.abs(v) >= 1e9) return `${symbol}${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `${symbol}${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e3) return `${symbol}${(v / 1e3).toFixed(2)}K`;
  return `${symbol}${v.toFixed(2)}`;
}

export function fmtNum(n: number | null | undefined, digits = 2): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtPct(n: number | null | undefined, digits = 2): string {
  if (n == null || Number.isNaN(n)) return '—';
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtRatio(n: number | null | undefined, digits = 2): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toFixed(digits);
}

export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
