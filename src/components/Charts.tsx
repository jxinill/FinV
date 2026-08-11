import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useTheme } from '@/context/ThemeContext';

interface SeriesPoint {
  year: number;
  [key: string]: number | null;
}

function useChartColors() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    grid: isDark ? 'rgb(36 57 61)' : 'rgb(228 221 209)',
    text: isDark ? 'rgb(138 160 160)' : 'rgb(107 117 115)',
    bull: isDark ? 'rgb(127 174 148)' : 'rgb(79 122 94)',
    bear: isDark ? 'rgb(196 112 122)' : 'rgb(180 87 79)',
    neutral: isDark ? 'rgb(211 173 107)' : 'rgb(185 138 62)',
    tooltipBg: isDark ? 'rgb(22 38 43)' : 'rgb(255 255 255)',
    tooltipBorder: isDark ? 'rgb(36 57 61)' : 'rgb(228 221 209)',
  };
}

function ChartTooltip({ active, payload, label, formatter }: any) {
  const c = useChartColors();
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-card px-3 py-2 shadow-card text-xs font-data"
      style={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}` }}
    >
      <div className="text-ink-muted mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="text-ink">
          <span style={{ color: p.color }}>● </span>
          {p.name}: {formatter ? formatter(p.value) : p.value}
        </div>
      ))}
    </div>
  );
}

export function RevenueEarningsChart({ data }: { data: SeriesPoint[] }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="year" stroke={c.text} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke={c.text} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => fmtAxis(v)} />
        <Tooltip content={<ChartTooltip formatter={fmtAxisMoney} />} cursor={{ fill: c.grid, opacity: 0.2 }} />
        <Bar dataKey="revenue" name="Revenue" fill={c.bull} radius={[3, 3, 0, 0]} />
        <Bar dataKey="netIncome" name="Net Income" fill={c.neutral} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MarginTrendChart({ data }: { data: SeriesPoint[] }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="year" stroke={c.text} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke={c.text} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
        <Tooltip content={<ChartTooltip formatter={(v: number) => `${v?.toFixed(1)}%`} />} />
        <ReferenceLine y={0} stroke={c.grid} />
        <Line type="monotone" dataKey="netMargin" name="Net Margin" stroke={c.bull} strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="roe" name="ROE" stroke={c.neutral} strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function fmtAxis(v: number): string {
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(0)}B`;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return String(v);
}

function fmtAxisMoney(v: number): string {
  if (v == null) return '—';
  if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  return `$${v.toFixed(0)}`;
}
