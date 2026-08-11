import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { BarShapeProps } from 'recharts';
import { useTheme } from '@/context/ThemeContext';
import { getPriceHistory, type PriceCandle, type Timeframe } from '@/lib/api';
import { Skeleton } from '@/components/ui';
import { fmtNum, fmtDate } from '@/lib/format';

const TIMEFRAMES: Timeframe[] = ['1D', '1W', '1M', '3M', '1Y', 'MAX'];

interface CandleDatum extends PriceCandle {
  body: [number, number];
  wick: [number, number];
  isUp: boolean;
  idx: number;
}

interface ChartColors {
  panelBg: string;
  panelBorder: string;
  grid: string;
  text: string;
  textDim: string;
  bull: string;
  bear: string;
  tooltipBg: string;
  tooltipBorder: string;
  crosshair: string;
}

function TradingViewChart({
  symbol,
  interval,
}: {
  symbol: string;
  theme: string;
  interval: string;
}) {
  const { theme } = useTheme();
  const [timeframe, setTimeframe] = useState<Timeframe>(() =>
    interval === 'W' ? '3M' : interval === 'M' ? '1Y' : '3M'
  );
  const [data, setData] = useState<CandleDatum[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [hoverCandle, setHoverCandle] = useState<CandleDatum | null>(null);

  const ticker = symbol.includes(':') ? symbol.split(':')[1] : symbol;

  const colors = useMemo<ChartColors>(() => {
    const isDark = theme === 'dark';
    return {
      panelBg: isDark ? 'rgb(16 28 33)' : 'rgb(252 250 247)',
      panelBorder: isDark ? 'rgb(36 57 61)' : 'rgb(228 221 209)',
      grid: isDark ? 'rgba(36 57 61, 0.5)' : 'rgba(228 221 209, 0.6)',
      text: isDark ? 'rgb(138 160 160)' : 'rgb(107 117 115)',
      textDim: isDark ? 'rgba(138 160 160, 0.6)' : 'rgba(107 117 115, 0.6)',
      bull: '#00E08A',
      bear: '#FF4D6D',
      tooltipBg: isDark ? 'rgb(22 38 43)' : 'rgb(255 255 255)',
      tooltipBorder: isDark ? 'rgb(36 57 61)' : 'rgb(228 221 209)',
      crosshair: isDark ? 'rgba(0 224 138, 0.4)' : 'rgba(0 168 107, 0.4)',
    };
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    setData(undefined);
    setError(null);
    setHoverCandle(null);
    getPriceHistory(ticker, timeframe)
      .then((candles) => {
        if (cancelled) return;
        if (candles.length === 0) {
          setError('No price history available for this symbol.');
          return;
        }
        setData(
          candles.map((c, i) => ({
            ...c,
            body: [Math.min(c.open, c.close), Math.max(c.open, c.close)] as [number, number],
            wick: [c.low, c.high] as [number, number],
            isUp: c.close >= c.open,
            idx: i,
          }))
        );
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load chart data.');
      });
    return () => {
      cancelled = true;
    };
  }, [ticker, timeframe]);

  const handleTimeframeChange = useCallback((tf: Timeframe) => {
    setTimeframe(tf);
  }, []);

  // Show a reasonable number of candles depending on timeframe
  const visible = useMemo(() => {
    if (!data) return [];
    const limits: Record<Timeframe, number> = { '1D': 78, '1W': 78, '1M': 30, '3M': 90, '1Y': 52, MAX: 120 };
    return data.slice(-limits[timeframe]);
  }, [data, timeframe]);

  const volMax = useMemo(
    () => (visible.length > 0 ? Math.max(...visible.map((d) => d.volume), 1) : 1),
    [visible]
  );

  const priceDomain = useMemo(() => {
    if (visible.length === 0) return [0, 1] as [number, number];
    const lows = visible.map((d) => d.low);
    const highs = visible.map((d) => d.high);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const pad = (max - min) * 0.08;
    return [min - pad, max + pad] as [number, number];
  }, [visible]);

  const renderWick = useCallback(
    (props: BarShapeProps) => <WickBar {...props} colors={colors} />,
    [colors]
  );
  const renderBody = useCallback(
    (props: BarShapeProps) => <BodyBar {...props} colors={colors} />,
    [colors]
  );
  const renderVol = useCallback(
    (props: BarShapeProps) => <VolBar {...props} colors={colors} />,
    [colors]
  );

  const lastClose = visible.length > 0 ? visible[visible.length - 1].close : null;
  const firstClose = visible.length > 0 ? visible[0].close : null;
  const periodChange = lastClose !== null && firstClose !== null ? lastClose - firstClose : 0;
  const periodChangePct =
    lastClose !== null && firstClose !== null && firstClose !== 0
      ? (periodChange / firstClose) * 100
      : 0;
  const isPeriodUp = periodChange >= 0;

  return (
    <div
      className="rounded-lg overflow-hidden border"
      style={{ background: colors.panelBg, borderColor: colors.panelBorder }}
    >
      {/* Header: symbol + timeframe selector */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b flex-wrap gap-2"
        style={{ borderColor: colors.panelBorder }}
      >
        <div className="flex items-center gap-3">
          <span className="font-data font-semibold text-sm" style={{ color: 'rgb(var(--ink))' }}>
            {ticker}
          </span>
          {lastClose !== null && (
            <span className="font-data text-sm" style={{ color: 'rgb(var(--ink))' }}>
              {fmtNum(lastClose, 2)}
            </span>
          )}
          {visible.length > 1 && (
            <span
              className="font-data text-xs"
              style={{ color: isPeriodUp ? colors.bull : colors.bear }}
            >
              {isPeriodUp ? '+' : ''}{fmtNum(periodChange, 2)} ({isPeriodUp ? '+' : ''}{fmtNum(periodChangePct, 2)}%)
            </span>
          )}
        </div>

        {/* Segmented timeframe control */}
        <div
          className="inline-flex rounded-md overflow-hidden border"
          style={{ borderColor: colors.panelBorder }}
        >
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => handleTimeframeChange(tf)}
              className="px-2.5 py-1 text-xs font-data transition-colors"
              style={{
                background:
                  timeframe === tf
                    ? 'rgba(0 224 138, 0.15)'
                    : 'transparent',
                color: timeframe === tf ? colors.bull : colors.textDim,
                borderRight:
                  tf !== 'MAX' ? `1px solid ${colors.panelBorder}` : 'none',
                fontWeight: timeframe === tf ? 600 : 400,
              }}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Chart body */}
      <div className="px-3 py-3" style={{ minHeight: 460 }}>
        {error ? (
          <div className="flex items-center justify-center" style={{ height: 460 }}>
            <p className="text-sm text-center" style={{ color: colors.text }}>
              {error}
            </p>
          </div>
        ) : data === undefined ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-[400px] w-full" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={460}>
            <ComposedChart
              data={visible}
              margin={{ top: 8, right: 48, left: 8, bottom: 0 }}
              onMouseMove={(e: any) => {
                if (e?.activePayload?.[0]?.payload) {
                  setHoverCandle(e.activePayload[0].payload as CandleDatum);
                }
              }}
              onMouseLeave={() => setHoverCandle(null)}
            >
              <CartesianGrid
                strokeDasharray="1 4"
                stroke={colors.grid}
                vertical={false}
              />
              <XAxis
                dataKey="date"
                stroke={colors.textDim}
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => fmtDate(v as string).slice(0, 6)}
                minTickGap={40}
              />
              <YAxis
                orientation="right"
                stroke={colors.textDim}
                fontSize={10}
                tickLine={false}
                axisLine={false}
                domain={priceDomain}
                width={44}
                tickFormatter={(v) => fmtNum(v, 0)}
              />
              <YAxis
                yAxisId="vol"
                orientation="right"
                hide
                domain={[0, volMax * 4]}
              />
              <Tooltip
                cursor={{ stroke: colors.crosshair, strokeWidth: 1, strokeDasharray: '3 3' }}
                content={<CandleTooltip colors={colors} />}
              />
              {/* Volume bars (rendered first, behind price) */}
              <Bar
                dataKey="volume"
                yAxisId="vol"
                barSize={2}
                shape={renderVol}
                isAnimationActive={false}
              />
              {/* Wicks */}
              <Bar
                dataKey="wick"
                barSize={1}
                shape={renderWick}
                isAnimationActive={false}
              />
              {/* Bodies */}
              <Bar
                dataKey="body"
                shape={renderBody}
                isAnimationActive={false}
              />
              {/* Close price line — subtle trend overlay */}
              <Line
                type="monotone"
                dataKey="close"
                stroke={colors.bull}
                strokeWidth={1}
                dot={false}
                isAnimationActive={false}
                opacity={0.15}
              />
              {/* Previous close reference line */}
              {firstClose !== null && (
                <ReferenceLine
                  y={firstClose}
                  stroke={colors.textDim}
                  strokeDasharray="2 4"
                  strokeWidth={0.5}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Footer: OHLCV strip */}
      {hoverCandle ? (
        <div
          className="flex items-center gap-4 px-4 py-2 border-t font-data text-xs flex-wrap"
          style={{ borderColor: colors.panelBorder, background: colors.panelBg }}
        >
          <OHLCVItem label="O" value={hoverCandle.open} colors={colors} />
          <OHLCVItem label="H" value={hoverCandle.high} colors={colors} />
          <OHLCVItem label="L" value={hoverCandle.low} colors={colors} />
          <OHLCVItem label="C" value={hoverCandle.close} colors={colors} highlight={hoverCandle.isUp ? 'bull' : 'bear'} />
          <OHLCVItem label="Vol" value={hoverCandle.volume} colors={colors} integer />
          <span style={{ color: colors.textDim }}>{fmtDate(hoverCandle.date)}</span>
        </div>
      ) : (
        <div
          className="flex items-center px-4 py-2 border-t font-data text-xs"
          style={{ borderColor: colors.panelBorder, background: colors.panelBg, color: colors.textDim }}
        >
          Hover over the chart to see candle details
        </div>
      )}
    </div>
  );
}

function OHLCVItem({
  label,
  value,
  colors,
  highlight,
  integer,
}: {
  label: string;
  value: number;
  colors: ChartColors;
  highlight?: 'bull' | 'bear';
  integer?: boolean;
}) {
  const color =
    highlight === 'bull'
      ? colors.bull
      : highlight === 'bear'
      ? colors.bear
      : 'rgb(var(--ink))';
  return (
    <span className="flex items-center gap-1">
      <span style={{ color: colors.textDim }}>{label}</span>
      <span style={{ color }}>{integer ? fmtNum(value, 0) : fmtNum(value, 2)}</span>
    </span>
  );
}

function CandleTooltip({ active, payload, colors }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as CandleDatum;
  if (!d) return null;
  return (
    <div
      className="rounded-lg px-3 py-2 shadow-lg font-data text-xs"
      style={{ background: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}` }}
    >
      <div style={{ color: colors.textDim }} className="mb-1">{fmtDate(d.date)}</div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        <span style={{ color: colors.textDim }}>Open</span>
        <span style={{ color: 'rgb(var(--ink))' }} className="text-right">{fmtNum(d.open, 2)}</span>
        <span style={{ color: colors.textDim }}>High</span>
        <span style={{ color: colors.bull }} className="text-right">{fmtNum(d.high, 2)}</span>
        <span style={{ color: colors.textDim }}>Low</span>
        <span style={{ color: colors.bear }} className="text-right">{fmtNum(d.low, 2)}</span>
        <span style={{ color: colors.textDim }}>Close</span>
        <span style={{ color: d.isUp ? colors.bull : colors.bear }} className="text-right">{fmtNum(d.close, 2)}</span>
        <span style={{ color: colors.textDim }}>Volume</span>
        <span style={{ color: 'rgb(var(--ink))' }} className="text-right">{fmtNum(d.volume, 0)}</span>
      </div>
    </div>
  );
}

function WickBar(props: BarShapeProps & { colors: ChartColors }) {
  const { x, width, y, height, payload, colors } = props as any;
  const isUp: boolean = payload.isUp;
  const color = isUp ? colors.bull : colors.bear;
  const cx = x + width / 2;
  return (
    <line
      x1={cx}
      x2={cx}
      y1={y}
      y2={y + height}
      stroke={color}
      strokeWidth={1}
    />
  );
}

function BodyBar(props: BarShapeProps & { colors: ChartColors }) {
  const { x, width, y, height, payload, colors } = props as any;
  const isUp: boolean = payload.isUp;
  const color = isUp ? colors.bull : colors.bear;
  const w = Math.max(width - 1, 1);
  const h = Math.max(height, 1);
  return (
    <g>
      <rect
        x={x + (width - w) / 2}
        y={y}
        width={w}
        height={h}
        fill={color}
        rx={1}
        style={{ filter: `drop-shadow(0 0 3px ${color}66)` }}
      />
    </g>
  );
}

function VolBar(props: BarShapeProps & { colors: ChartColors }) {
  const { x, width, y, height, payload, colors } = props as any;
  const isUp: boolean = payload.isUp;
  const color = isUp ? colors.bull : colors.bear;
  const w = Math.max(width - 1, 1);
  const h = Math.max(height, 1);
  return (
    <rect
      x={x + (width - w) / 2}
      y={y}
      width={w}
      height={h}
      fill={color}
      opacity={0.25}
      rx={0.5}
    />
  );
}

export default TradingViewChart;
