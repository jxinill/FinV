import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, TrendingUp, TrendingDown, Calculator, Percent, BarChart3, ArrowRight } from 'lucide-react';
import { Card, SectionTitle, Badge, Skeleton, ErrorBanner } from '@/components/ui';
import { TickRing } from '@/components/BrandMotifs';
import { Reveal } from '@/components/Reveal';
import { getTickerUniverse, getCompanyFacts, buildAnnualSeries, getQuote, lookupByTicker } from '@/lib/api';
import { fmtPct, fmtRatio } from '@/lib/format';
import { useCurrencyFormatters } from '@/context/CurrencyContext';
import type { AnnualDatum, Quote } from '@/types';

const LAST_SEARCH_KEY = 'finverse-last-ticker';

export function getLastSearchedTicker(): string | null {
  return localStorage.getItem(LAST_SEARCH_KEY);
}

export function setLastSearchedTicker(ticker: string) {
  localStorage.setItem(LAST_SEARCH_KEY, ticker);
}

interface FmtFns {
  fmtCurrency: (n: number | null | undefined, digits?: number) => string;
  fmtCompact: (n: number | null | undefined) => string;
}

function buildExplainers(fmt: FmtFns) {
  return [
  {
    id: 'bull-bear',
    icon: TrendingUp,
    title: 'Bullish vs. Bearish',
    body: (ex?: ExampleData) => (
      <>
        <p>
          A <span className="text-bull font-medium">bullish</span> investor expects a stock to rise — they see upside in the business, the sector, or the macro backdrop. A <span className="text-bear font-medium">bearish</span> investor expects it to fall — they see risk, overvaluation, or deterioration.
        </p>
        <p>
          {ex ? (
            <>For <span className="font-data text-ink">{ex.ticker}</span>, the most recent quote showed a day change of <span className={ex.quote?.dp != null && ex.quote.dp >= 0 ? 'text-bull' : 'text-bear'}>{fmtPct(ex.quote?.dp)}</span> — a {ex.quote?.dp != null && ex.quote.dp >= 0 ? 'bullish' : 'bearish'} single-day signal, though one day is never the whole story.</>
          ) : (
            <>Search a company on the home page and we'll use its real numbers here as a worked example.</>
          )}
        </p>
      </>
    ),
  },
  {
    id: 'value',
    icon: Percent,
    title: 'Undervalued vs. Overvalued',
    body: (ex?: ExampleData) => (
      <>
        <p>
          A stock is <span className="text-bull font-medium">undervalued</span> when its market price is below what fundamentals suggest it's worth, and <span className="text-bear font-medium">overvalued</span> when it's above. The hard part is estimating that "worth."
        </p>
        <p>
          {ex?.pe ? (
            <>At a price of {fmt.fmtCurrency(ex.price)} with trailing EPS of {fmt.fmtCurrency(ex.eps)}, {ex.ticker} trades at a P/E of {fmtRatio(ex.pe)}. Whether that's "cheap" depends on growth — which is what the DCF on the company page tries to quantify.</>
          ) : (
            <>Once you pull up a company, we'll show its P/E here as a concrete example of how price meets earnings.</>
          )}
        </p>
      </>
    ),
  },
  {
    id: 'pe',
    icon: BarChart3,
    title: 'P/E Ratio',
    body: (ex?: ExampleData) => (
      <>
        <p>
          The price-to-earnings (P/E) ratio is price per share divided by earnings per share. It tells you how many dollars you pay for each dollar of annual profit. A lower P/E can mean "cheap" — or it can mean the market expects earnings to fall.
        </p>
        <p>
          {ex?.pe ? (
            <>For {ex.ticker}: {fmt.fmtCurrency(ex.price)} ÷ {fmt.fmtCurrency(ex.eps)} = <span className="font-data text-ink">{fmtRatio(ex.pe)}</span>. Compare this to the sector average — not to zero — to judge whether it's high or low.</>
          ) : (
            <>Search a company and we'll compute its live P/E here.</>
          )}
        </p>
      </>
    ),
  },
  {
    id: 'dcf',
    icon: Calculator,
    title: 'DCF (Discounted Cash Flow)',
    body: (ex?: ExampleData) => (
      <>
        <p>
          A DCF values a business as the present value of its future free cash flows. You project cash flows for a few years, estimate a "terminal value" for everything after, and discount both back to today using a rate (WACC) that reflects risk.
        </p>
        <p>
          {ex?.fcf != null ? (
            <>Using {ex.ticker}'s latest free cash flow of {fmt.fmtCompact(ex.fcf)} as the base, the company dashboard lets you adjust growth, WACC, and terminal growth sliders to see how intrinsic value moves in real time.</>
          ) : (
            <>Open any company dashboard and the DCF panel will let you drag the sliders to feel how each assumption changes intrinsic value.</>
          )}
        </p>
      </>
    ),
  },
  {
    id: 'roe',
    icon: TrendingUp,
    title: 'ROE (Return on Equity)',
    body: (ex?: ExampleData) => (
      <>
        <p>
          ROE is net income divided by shareholder equity — how much profit a company generates per dollar of owner capital. High ROE is good, but only if it comes from operations, not from piling on debt.
        </p>
        <p>
          {ex?.roe != null ? (
            <>{ex.ticker}'s most recent ROE was <span className="font-data text-ink">{fmtRatio(ex.roe)}%</span>. Above ~15% is generally considered strong; below ~10% can signal a thin-margin or capital-heavy business.</>
          ) : (
            <>Search a company and we'll show its real ROE here.</>
          )}
        </p>
      </>
    ),
  },
  ];
}

interface ExampleData {
  ticker: string;
  quote: Quote | null;
  price: number | null;
  eps: number | null;
  pe: number | null;
  fcf: number | null;
  roe: number | null;
}

export function LearnPage() {
  const [example, setExample] = useState<ExampleData | null | undefined>(undefined);
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  const explainers = buildExplainers({ fmtCurrency, fmtCompact });

  useEffect(() => {
    const ticker = getLastSearchedTicker();
    if (!ticker) {
      setExample(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const ref = await lookupByTicker(ticker);
        if (!ref || cancelled) {
          setExample(null);
          return;
        }
        const [qRes, fRes] = await Promise.allSettled([getQuote(ref.ticker), getCompanyFacts(ref.cik)]);
        if (cancelled) return;
        const quote = qRes.status === 'fulfilled' ? qRes.value : null;
        const series: AnnualDatum[] = fRes.status === 'fulfilled' ? buildAnnualSeries(fRes.value) : [];
        const latest = series[series.length - 1];
        const price = quote?.c ?? null;
        const eps = latest?.eps ?? null;
        const pe = price != null && eps != null && eps > 0 ? price / eps : null;
        setExample({
          ticker: ref.ticker,
          quote,
          price,
          eps,
          pe,
          fcf: latest?.fcf ?? null,
          roe: latest?.roe ?? null,
        });
      } catch {
        if (!cancelled) setExample(null);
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
          <div className="inline-flex items-center gap-2 text-bull mb-3">
            <BookOpen className="w-6 h-6" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h1 className="font-sans font-bold text-3xl text-ink">Learn the language of stocks</h1>
        </Reveal>
        <Reveal delay={160}>
          <p className="text-ink-muted mt-3 max-w-2xl mx-auto">
            Plain-language explainers for the ideas you'll see across FinVerse — with real numbers from real companies.
          </p>
        </Reveal>
      </header>

      {/* Worked example banner */}
      <Card className="p-4">
        {example === undefined ? (
          <Skeleton className="h-8 w-full" />
        ) : example === null ? (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-ink-muted">
              Search a company on the <Link to="/" className="text-bull hover:underline">home page</Link> and we'll use its real numbers as the worked example below.
            </p>
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink hover:text-bull">
              Search a company <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <Badge tone="bull">Worked example</Badge>
              <span className="font-data font-semibold text-ink">{example.ticker}</span>
              {example.price != null && <span className="text-sm text-ink-muted font-data">{fmtCurrency(example.price)}</span>}
            </div>
            <Link to={`/stock/${example.ticker}`} className="inline-flex items-center gap-1.5 text-sm text-ink hover:text-bull">
              Open dashboard <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        )}
      </Card>

      {/* Explainers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {explainers.map((e, i) => (
          <Reveal key={e.id} delay={i * 100}>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-9 h-9 rounded-card flex items-center justify-center"
                  style={{ background: 'color-mix(in srgb, rgb(var(--bull)) 12%, transparent)' }}
                >
                  <e.icon className="w-4.5 h-4.5 text-bull" aria-hidden />
                </div>
                <h2 className="font-sans font-semibold text-lg text-ink">{e.title}</h2>
              </div>
              <div className="space-y-3 text-sm text-ink-muted leading-relaxed">
                {e.body(example ?? undefined)}
              </div>
            </Card>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
