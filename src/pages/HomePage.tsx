import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, BookOpen, BarChart3, Globe, ShieldAlert, ArrowRight } from 'lucide-react';
import { SearchBar } from '@/components/SearchBar';
import { Card, SectionTitle, Badge, Skeleton, ErrorBanner } from '@/components/ui';
import { Reveal } from '@/components/Reveal';
import { getTickerUniverse, getQuote } from '@/lib/api';
import { fmtPct } from '@/lib/format';
import { useCurrencyFormatters } from '@/context/CurrencyContext';
import type { TickerEntry, Quote } from '@/types';

const TRENDING = [
  { ticker: 'AAPL', name: 'Apple Inc.' },
  { ticker: 'MSFT', name: 'Microsoft Corp.' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.' },
  { ticker: 'GOOGL', name: 'Alphabet Inc.' },
  { ticker: 'META', name: 'Meta Platforms' },
  { ticker: 'TSLA', name: 'Tesla Inc.' },
  { ticker: 'JPM', name: 'JPMorgan Chase' },
];

const PILLARS = [
  {
    icon: BookOpen,
    title: 'Learn',
    desc: 'Plain-language explainers for P/E, DCF, ROE and more — with real numbers from real companies.',
    to: '/learn',
    tone: 'bull' as const,
  },
  {
    icon: BarChart3,
    title: 'Quant',
    desc: 'Factor scores across momentum, value, quality, and low-volatility — a composite read on a stock.',
    to: '/quant',
    tone: 'neutral' as const,
  },
  {
    icon: Globe,
    title: 'Macro',
    desc: 'A plain-language market regime label backed by FRED data — never a claim without a source.',
    to: '/macro',
    tone: 'bull' as const,
  },
  {
    icon: ShieldAlert,
    title: 'Legal & Risk',
    desc: 'Green, yellow, and red flags scanned from SEC filings — insider activity, litigation, new risk language.',
    to: '/legal',
    tone: 'bear' as const,
  },
];

export function HomePage() {
  const [trending, setTrending] = useState<TickerEntry[]>([]);
  const [quotes, setQuotes] = useState<Record<string, Quote | null>>({});
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const { fmtCurrency } = useCurrencyFormatters();

  useEffect(() => {
    getTickerUniverse()
      .then((u) => {
        const map = new Map(u.map((e) => [e.ticker, e]));
        setTrending(
          TRENDING.map((t) => map.get(t.ticker)).filter(
            (e): e is TickerEntry => !!e
          )
        );
      })
      .catch(() => setTrending([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setQuotesLoading(true);
    setQuoteError(null);
    Promise.allSettled(TRENDING.map((t) => getQuote(t.ticker)))
      .then((results) => {
        if (cancelled) return;
        const q: Record<string, Quote | null> = {};
        results.forEach((r, i) => {
          q[TRENDING[i].ticker] = r.status === 'fulfilled' ? r.value : null;
        });
        setQuotes(q);
        const allFailed = results.every((r) => r.status === 'rejected');
        if (allFailed) setQuoteError("Couldn't load live quotes right now — try again in a moment.");
        setQuotesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="text-center py-8 sm:py-12">
        <Reveal>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-line text-xs font-data text-ink-muted mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-bull animate-pulse" />
            Live US equity data · SEC EDGAR · FRED · Finnhub
          </div>
        </Reveal>
        <Reveal delay={100}>
          <h1 className="font-sans font-bold text-3xl sm:text-5xl text-ink tracking-tight max-w-3xl mx-auto leading-tight">
            Know the company.{' '}
            Not just the{' '}
            <span className="text-bull">ticker</span>.
          </h1>
        </Reveal>
        <Reveal delay={200}>
          <p className="text-ink-muted mt-4 max-w-xl mx-auto text-base sm:text-lg leading-relaxed">
            FinVerse brings real financials, valuation models, and market context into one place. Built for people who want to understand what they're buying, not just chase a candle.
          </p>
        </Reveal>
        <Reveal delay={300}>
          <div className="max-w-xl mx-auto mt-8">
            <SearchBar placeholder="Search any ticker or company — e.g. AAPL or Apple" size="lg" autoFocus />
          </div>
        </Reveal>
      </section>

      {/* Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PILLARS.map((p, i) => (
          <Reveal key={p.to} delay={i * 80} className="h-full">
            <Link to={p.to}>
              <Card className="p-5 h-full hover:border-bull/40 transition-colors group">
                <div
                  className="w-10 h-10 rounded-card flex items-center justify-center mb-3"
                  style={{ background: 'color-mix(in srgb, rgb(var(--bull)) 12%, transparent)' }}
                >
                  <p.icon className="w-5 h-5 text-bull" aria-hidden />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="font-sans font-semibold text-ink">{p.title}</h3>
                  <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-bull transition-colors" aria-hidden />
                </div>
                <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{p.desc}</p>
              </Card>
            </Link>
          </Reveal>
        ))}
      </section>

      {/* Trending */}
      <section>
        <Reveal>
          <SectionTitle sub="A snapshot of widely held US equities — quotes refresh every 60 seconds.">
            <span className="inline-flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-bull" aria-hidden />
              Trending tickers
            </span>
          </SectionTitle>
        </Reveal>

        {quoteError && <ErrorBanner message={quoteError} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TRENDING.map((t) => {
            const q = quotes[t.ticker];
            return (
              <Link key={t.ticker} to={`/stock/${t.ticker}`}>
                <Card className="p-4 hover:border-bull/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-data font-semibold text-ink">{t.ticker}</div>
                      <div className="text-xs text-ink-muted truncate max-w-[140px]">{t.name}</div>
                    </div>
                    {quotesLoading ? (
                      <Skeleton className="w-16 h-5" />
                    ) : q ? (
                      <Badge tone={q.dp != null && q.dp >= 0 ? 'bull' : 'bear'}>
                        {fmtPct(q.dp)}
                      </Badge>
                    ) : (
                      <span className="text-xs text-ink-muted">—</span>
                    )}
                  </div>
                  <div className="mt-3 font-data text-lg text-ink">
                    {quotesLoading ? <Skeleton className="w-20 h-6" /> : q ? fmtCurrency(q.c) : '—'}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Disclaimer banner */}
      <section>
        <Reveal>
          <Card className="p-4 flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-neutral shrink-0" aria-hidden />
            <p className="text-sm text-ink-muted">
              FinVerse is an <span className="text-ink font-medium">educational project — not financial advice</span>. Data is sourced from SEC EDGAR, FRED, and Finnhub and may be delayed or incomplete. Always do your own research.
            </p>
          </Card>
        </Reveal>
      </section>
    </div>
  );
}
