import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, ChevronLeft, ChevronRight, ExternalLink,
  Newspaper, Building2, TrendingUp, TrendingDown,
} from 'lucide-react';
import { SearchBar } from '@/components/SearchBar';
import { Card, Badge, Skeleton, ErrorBanner, Stat, SectionTitle } from '@/components/ui';
import { RevenueEarningsChart, MarginTrendChart } from '@/components/Charts';
import TradingViewChart from '@/components/TradingViewChart';
import { useTheme } from '@/context/ThemeContext';
import { useChartInterval } from '@/context/ChartIntervalContext';
import {
  getQuote, getCompanyFacts, buildAnnualSeries, lookupByTicker,
  getCompanyProfile, getCompanyNews, getPeers,
} from '@/lib/api';
import {
  runDCF, runJustifiedPB, verdictFromValue, isFinancialCompany,
  bookValuePerShare, latestFCF, latestSharesOut, latestROE, type Verdict,
} from '@/lib/valuation';
import { computeFactorScores } from '@/lib/quant';
import { fmtNum, fmtPct, fmtRatio, fmtDate } from '@/lib/format';
import { useCurrencyFormatters } from '@/context/CurrencyContext';
import type { AnnualDatum, CompanyRef, Quote, CompanyProfile, CompanyNewsItem } from '@/types';
import { setLastSearchedTicker } from '@/pages/LearnPage';

type TabId = 'overview' | 'financials' | 'valuation' | 'news';

export function StockPage() {
  const { ticker } = useParams<{ ticker: string }>();
  const [company, setCompany] = useState<CompanyRef | null | undefined>(undefined);
  const [quote, setQuote] = useState<Quote | null | undefined>(undefined);
  const [profile, setProfile] = useState<CompanyProfile | null | undefined>(undefined);
  const [series, setSeries] = useState<AnnualDatum[] | undefined>(undefined);
  const [news, setNews] = useState<CompanyNewsItem[] | null | undefined>(undefined);
  const [peerTickers, setPeerTickers] = useState<string[] | undefined>(undefined);
  const [peerQuotes, setPeerQuotes] = useState<Record<string, Quote | null>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker) return;
    setCompany(undefined);
    setQuote(undefined)
    setProfile(undefined)
    setSeries(undefined)
    setNews(undefined)
    setPeerTickers(undefined)
    setPeerQuotes({})
    setError(null)

    let cancelled = false;
    (async () => {
      try {
        const r = await lookupByTicker(ticker);
        if (cancelled) return;
        if (!r) {
          setError(`Couldn't find "${ticker}". Try searching for it on the home page.`);
          return;
        }
        setCompany(r);
        setLastSearchedTicker(r.ticker);

        const [qRes, fRes, pRes, nRes, peerRes] = await Promise.allSettled([
          getQuote(r.ticker),
          getCompanyFacts(r.cik),
          getCompanyProfile(r.ticker),
          getCompanyNews(r.ticker),
          getPeers(r.ticker),
        ]);
        if (cancelled) return;

        setQuote(qRes.status === 'fulfilled' ? qRes.value : null);
        setSeries(fRes.status === 'fulfilled' ? buildAnnualSeries(fRes.value) : []);
        setProfile(pRes.status === 'fulfilled' ? pRes.value : null);
        setNews(nRes.status === 'fulfilled' ? nRes.value : null);

        if (peerRes.status === 'fulfilled') {
          const peers = peerRes.value;
          setPeerTickers(peers);
          const pq = await Promise.allSettled(peers.map((p) => getQuote(p)));
          if (cancelled) return;
          const qmap: Record<string, Quote | null> = {};
          pq.forEach((res, i) => { qmap[peers[i]] = res.status === 'fulfilled' ? res.value : null; });
          setPeerQuotes(qmap);
        } else {
          setPeerTickers([]);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Something went wrong.');
      }
    })();
    return () => { cancelled = true; };
  }, [ticker]);

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
        <ErrorBanner message={error} />
        <Card className="p-6">
          <SearchBar autoFocus />
        </Card>
      </div>
    );
  }

  if (company === undefined) return <DashboardSkeleton />;

  return company ? (
    <TerminalLayout
      company={company}
      quote={quote ?? null}
      profile={profile ?? null}
      series={series ?? []}
      news={news ?? null}
      peerTickers={peerTickers ?? []}
      peerQuotes={peerQuotes}
    />
  ) : null;
}

// ============== Terminal layout ==============
function TerminalLayout({
  company, quote, profile, series, news, peerTickers, peerQuotes,
}: {
  company: CompanyRef;
  quote: Quote | null;
  profile: CompanyProfile | null;
  series: AnnualDatum[];
  news: CompanyNewsItem[] | null;
  peerTickers: string[];
  peerQuotes: Record<string, Quote | null>;
}) {
  const [tab, setTab] = useState<TabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  const { theme } = useTheme();
  const { interval } = useChartInterval();

  const financial = useMemo(() => isFinancialCompany(series), [series]);
  const factorScores = useMemo(() => computeFactorScores(series, quote), [series, quote]);

  const price = quote?.c ?? null;
  const fcf = latestFCF(series);
  const shares = latestSharesOut(series);
  const roe = latestROE(series);
  const bvps = bookValuePerShare(series);

  const [dcfGrowth, setDcfGrowth] = useState(0.08);
  const [wacc, setWacc] = useState(0.09);
  const [terminalGrowth, setTerminalGrowth] = useState(0.025);
  const [coe, setCoe] = useState(0.1);
  const [pbTerminalGrowth, setPbTerminalGrowth] = useState(0.03);

  const dcfResult = useMemo(() => {
    if (fcf == null || shares == null || fcf <= 0) return null;
    return runDCF({ baseFCF: fcf, growthRate: dcfGrowth, wacc, terminalGrowth, sharesOut: shares });
  }, [fcf, shares, dcfGrowth, wacc, terminalGrowth]);

  const pbResult = useMemo(() => {
    if (roe == null || bvps == null) return null;
    return runJustifiedPB({ roe, costOfEquity: coe, terminalGrowth: pbTerminalGrowth, bookValuePerShare: bvps });
  }, [roe, bvps, coe, pbTerminalGrowth]);

  const intrinsicValue = financial ? pbResult?.intrinsicValuePerShare ?? null : dcfResult?.intrinsicValuePerShare ?? null;
  const verdict: Verdict = verdictFromValue(intrinsicValue, price);

  const compositeTone: 'bull' | 'bear' | 'neutral' =
    verdict === 'Undervalued' && factorScores.composite >= 50 ? 'bull'
    : verdict === 'Overvalued' && factorScores.composite < 40 ? 'bear'
    : 'neutral';

  const peRatio = price && series.length > 0
    ? (() => { const e = series[series.length - 1]?.eps; return e && e > 0 ? price / e : null; })()
    : null;
  const divYield = price && series.length > 0
    ? (() => { const d = series[series.length - 1]?.dividends; return d && d > 0 ? (d / price) * 100 : null; })()
    : null;
  const marketCap = price && shares ? price * shares : null;
  const secFilingsUrl = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${company.cik}&type=10-K`;

  const up = quote?.dp != null && quote.dp >= 0;
  // Prefer the clean SEC exchange label (e.g. "NASDAQ", "NYSE") over Finnhub's
  // verbose string (e.g. "NASDAQ NMS - GLOBAL MARKET", "NEW YORK STOCK EXCHANGE, INC.")
  const exchangeLabel = company.exchange || 'US';

  return (
    <div className="space-y-0">
      {/* ===== Symbol Header Bar ===== */}
      <div className="surface rounded-card border border-line rounded-b-none">
        <div className="flex items-start justify-between gap-4 flex-wrap px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {profile?.logo ? (
              <img src={profile.logo} alt="" className="w-12 h-12 rounded-md object-contain shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-md surface flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-ink-muted" aria-hidden />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-data font-bold text-2xl text-ink">{company.ticker}</span>
                <span className="text-xs font-data text-ink-muted uppercase tracking-wide">{exchangeLabel}</span>
              </div>
              <h1 className="font-sans font-semibold text-base text-ink truncate">{company.title}</h1>
            </div>
          </div>

          {/* Price + change */}
          <div className="text-right">
            {quote ? (
              <>
                <div className="font-data font-bold text-3xl text-ink leading-none">{fmtCurrency(quote.c)}</div>
                <div className={`font-data text-sm mt-1 flex items-center justify-end gap-1 ${up ? 'text-bull' : 'text-bear'}`}>
                  {up ? <TrendingUp className="w-4 h-4" aria-hidden /> : <TrendingDown className="w-4 h-4" aria-hidden />}
                  {fmtCurrency(quote.d)} ({fmtPct(quote.dp)})
                </div>
              </>
            ) : quote === null ? (
              <div className="text-sm text-ink-muted">Quote unavailable</div>
            ) : (
              <Skeleton className="h-10 w-28" />
            )}
          </div>
        </div>

        {/* Quote strip — dense */}
        <div className="border-t border-line px-5 py-2.5 flex flex-wrap gap-x-6 gap-y-1 text-xs font-data">
          <QuoteMini label="Open" value={quote ? fmtCurrency(quote.o) : '—'} />
          <QuoteMini label="Prev Close" value={quote ? fmtCurrency(quote.pc) : '—'} />
          <QuoteMini label="Day High" value={quote ? fmtCurrency(quote.h) : '—'} />
          <QuoteMini label="Day Low" value={quote ? fmtCurrency(quote.l) : '—'} />
          <QuoteMini label="Mkt Cap" value={fmtCompact(marketCap)} />
          <QuoteMini label="P/E" value={peRatio ? fmtRatio(peRatio) : '—'} />
          <QuoteMini label="EPS" value={series.length > 0 ? fmtCurrency(series[series.length - 1]?.eps ?? null) : '—'} />
          <QuoteMini label="Div Yield" value={divYield ? `${fmtRatio(divYield)}%` : '—'} />
          <div className="ml-auto"><Badge tone={compositeTone}>{verdict === 'N/A' ? 'Insufficient data' : verdict}</Badge></div>
        </div>
      </div>

      {/* ===== Body: sidebar + main ===== */}
      <div className="flex gap-0">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="hidden lg:block w-[200px] shrink-0 surface rounded-card rounded-t-none border-r border-line">
            <div className="px-3 py-3">
              <div className="text-[10px] uppercase tracking-wider text-ink-muted font-data mb-2">Peers</div>
              {peerTickers === undefined ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
              ) : peerTickers.length === 0 ? (
                <p className="text-xs text-ink-muted">No peers found.</p>
              ) : (
                <div className="space-y-1">
                  {peerTickers.map((pt) => {
                    const pq = peerQuotes[pt];
                    const pUp = pq?.dp != null && pq.dp >= 0;
                    return (
                      <Link key={pt} to={`/stock/${pt}`}>
                        <div className="rounded-md px-2 py-2 hover:bg-bull/10 transition-colors cursor-pointer border border-transparent hover:border-bull/30">
                          <div className="flex items-center justify-between">
                            <span className="font-data font-semibold text-sm text-ink">{pt}</span>
                            {pq ? (
                              <span className={`text-xs font-data ${pUp ? 'text-bull' : 'text-bear'}`}>
                                {pUp ? '+' : ''}{fmtPct(pq.dp)}
                              </span>
                            ) : (
                              <Skeleton className="w-10 h-3" />
                            )}
                          </div>
                          {pq && <div className="text-xs text-ink-muted font-data mt-0.5">{fmtCurrency(pq.c)}</div>}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
              <div className="mt-4 pt-3 border-t border-line">
                <Link to="/" className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
                  <ArrowLeft className="w-3 h-3" /> Home
                </Link>
              </div>
            </div>
          </aside>
        )}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="hidden lg:flex surface rounded-card rounded-t-none rounded-r-none border-l border-line w-6 items-center justify-center hover:bg-bull/10 transition-colors"
            aria-label="Show peer watchlist"
          >
            <ChevronRight className="w-4 h-4 text-ink-muted" />
          </button>
        )}

        {/* Main column */}
        <div className="flex-1 min-w-0">
          {/* Collapse button when sidebar is open */}
          {sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="hidden lg:flex absolute -ml-6 mt-2 w-5 h-5 items-center justify-center surface rounded-full border border-line hover:bg-bull/10 transition-colors z-10"
              aria-label="Hide peer watchlist"
            >
              <ChevronLeft className="w-3 h-3 text-ink-muted" />
            </button>
          )}

          {/* Chart — dominant */}
          <div className="surface border-x border-b border-line rounded-card rounded-t-none overflow-hidden">
            <div className="px-4 py-2 border-b border-line flex items-center justify-between">
              <span className="text-xs font-data text-ink-muted uppercase tracking-wide">Price Chart</span>
              <span className="text-[10px] text-ink-muted font-data">Data: Yahoo Finance</span>
            </div>
            <div className="p-3">
              <TradingViewChart symbol={`${exchangeLabel}:${company.ticker}`} theme={theme} interval={interval} />
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-line surface rounded-card rounded-t-none">
            {(['overview', 'financials', 'valuation', 'news'] as TabId[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2.5 text-sm font-data capitalize transition-colors border-b-2 ${
                  tab === t
                    ? 'text-ink border-bull'
                    : 'text-ink-muted border-transparent hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="surface border-x border-b border-line rounded-card rounded-t-none p-4 min-h-[300px]">
            {tab === 'overview' && (
              <OverviewTab
                company={company} profile={profile} quote={quote}
                series={series} factorScores={factorScores} verdict={verdict}
                compositeTone={compositeTone} secFilingsUrl={secFilingsUrl}
                marketCap={marketCap} peRatio={peRatio} divYield={divYield}
              />
            )}
            {tab === 'financials' && (
              <FinancialsTab series={series} ticker={company.ticker} />
            )}
            {tab === 'valuation' && (
              <ValuationTab
                financial={financial} dcfResult={dcfResult} pbResult={pbResult}
                price={price} verdict={verdict} fcf={fcf} shares={shares}
                roe={roe} bvps={bvps}
                dcfGrowth={dcfGrowth} setDcfGrowth={setDcfGrowth}
                wacc={wacc} setWacc={setWacc}
                terminalGrowth={terminalGrowth} setTerminalGrowth={setTerminalGrowth}
                coe={coe} setCoe={setCoe}
                pbTerminalGrowth={pbTerminalGrowth} setPbTerminalGrowth={setPbTerminalGrowth}
              />
            )}
            {tab === 'news' && (
              <NewsTab news={news} ticker={company.ticker} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============== Tabs ==============
function OverviewTab({
  company, profile, quote, series, factorScores, verdict, compositeTone, secFilingsUrl, marketCap, peRatio, divYield,
}: {
  company: CompanyRef;
  profile: CompanyProfile | null;
  quote: Quote | null;
  series: AnnualDatum[];
  factorScores: { composite: number; momentum: number; value: number; quality: number; lowVolatility: number };
  verdict: Verdict;
  compositeTone: 'bull' | 'bear' | 'neutral';
  secFilingsUrl: string;
  marketCap: number | null;
  peRatio: number | null;
  divYield: number | null;
}) {
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  return (
    <div className="space-y-4">
      {/* Company info */}
      <div>
        <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-3">Company Info</h3>
        {profile === null ? (
          <ErrorBanner message={`Couldn't load company profile for ${company.ticker} right now.`} />
        ) : profile ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <InfoRow label="Industry" value={profile.finnhubIndustry || '—'} />
            <InfoRow label="Employees" value={profile.employeeTotal ? fmtNum(profile.employeeTotal, 0) : '—'} />
            <InfoRow label="HQ" value={profile.country || '—'} />
            <InfoRow label="Address" value={profile.address || '—'} />
            <InfoRow label="Phone" value={profile.phone || '—'} />
            {profile.weburl && (
              <div>
                <div className="text-[10px] uppercase text-ink-muted font-data">Website</div>
                <a href={profile.weburl} target="_blank" rel="noopener noreferrer" className="text-sm font-data text-ink hover:text-bull transition-colors break-all">
                  {profile.weburl.replace(/^https?:\/\//, '')}
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8" />)}
          </div>
        )}
      </div>

      {/* Key stats */}
      <div>
        <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-3">Key Statistics</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <Stat label="52W High" value={quote ? fmtCurrency(quote.h) : '—'} />
          <Stat label="52W Low" value={quote ? fmtCurrency(quote.l) : '—'} />
          <Stat label="Market Cap" value={fmtCompact(marketCap)} />
          <Stat label="P/E (trailing)" value={peRatio ? fmtRatio(peRatio) : '—'} />
          <Stat label="EPS (TTM)" value={series.length > 0 ? fmtCurrency(series[series.length - 1]?.eps ?? null) : '—'} />
          <Stat label="Div Yield" value={divYield ? `${fmtRatio(divYield)}%` : '—'} />
          <Stat label="Shares Out" value={series.length > 0 ? fmtCompact(series[series.length - 1]?.sharesOut ?? null) : '—'} />
          <Stat label="Quant composite" value={`${factorScores.composite}/100`} tone={factorScores.composite >= 60 ? 'bull' : factorScores.composite < 40 ? 'bear' : 'neutral'} />
        </div>
      </div>

      {/* Composite verdict */}
      <div>
        <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-3">Composite Verdict</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FactorMini label="Valuation" value={verdict} tone={verdict === 'Undervalued' ? 'bull' : verdict === 'Overvalued' ? 'bear' : 'neutral'} />
          <FactorMini label="Quant composite" value={`${factorScores.composite}/100`} tone={factorScores.composite >= 60 ? 'bull' : factorScores.composite < 40 ? 'bear' : 'neutral'} />
          <FactorMini label="Macro regime" value="See Macro page" tone="neutral" />
        </div>
        <p className="text-xs text-ink-muted mt-3">Educational estimate only — not financial advice.</p>
      </div>

      {/* SEC filings link */}
      <div>
        <a
          href={secFilingsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-card border border-line text-sm font-data text-ink hover:text-bull hover:border-bull/40 transition-colors"
        >
          <ExternalLink className="w-4 h-4" aria-hidden />
          View Official Financial Filings & Investor Relations
        </a>
        <p className="text-xs text-ink-muted mt-2">Opens SEC EDGAR — 10-K annual reports, 10-Q quarterly reports, and more.</p>
      </div>
    </div>
  );
}

function FinancialsTab({ series, ticker }: { series: AnnualDatum[]; ticker: string }) {
  return (
    <div className="space-y-5">
      {series.length === 0 ? (
        <ErrorBanner message={`Couldn't load financial statements for ${ticker} right now — try again in a moment.`} />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-2">Revenue & Earnings</h3>
              <RevenueEarningsChart data={series.map((d) => ({ year: d.year, revenue: d.revenue, netIncome: d.netIncome }))} />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-2">Margin & ROE Trend</h3>
              <MarginTrendChart data={series.map((d) => ({ year: d.year, netMargin: d.netMargin, roe: d.roe }))} />
            </div>
          </div>
          <div>
            <h3 className="text-xs uppercase tracking-wide text-ink-muted font-data mb-2">Financial Statements (5-year, SEC EDGAR XBRL)</h3>
            <FinancialTable series={series} />
          </div>
        </>
      )}
    </div>
  );
}

function ValuationTab({
  financial, dcfResult, pbResult, price, verdict, fcf, shares, roe, bvps,
  dcfGrowth, setDcfGrowth, wacc, setWacc, terminalGrowth, setTerminalGrowth,
  coe, setCoe, pbTerminalGrowth, setPbTerminalGrowth,
}: {
  financial: boolean;
  dcfResult: { intrinsicValuePerShare: number | null; totalValue: number } | null;
  pbResult: { intrinsicValuePerShare: number; justifiedPB: number } | null;
  price: number | null;
  verdict: Verdict;
  fcf: number | null;
  shares: number | null;
  roe: number | null;
  bvps: number | null;
  dcfGrowth: number; setDcfGrowth: (v: number) => void;
  wacc: number; setWacc: (v: number) => void;
  terminalGrowth: number; setTerminalGrowth: (v: number) => void;
  coe: number; setCoe: (v: number) => void;
  pbTerminalGrowth: number; setPbTerminalGrowth: (v: number) => void;
}) {
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-sans font-semibold text-ink">
          {financial ? 'Justified P/B Model' : 'DCF Model'}
        </h3>
        <span className="text-xs text-ink-muted">
          {financial ? 'For banks & financials' : '5-year free cash flow projection'}
        </span>
      </div>

      {financial ? (
        pbResult ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-4">
              <Slider label="ROE (return on equity)" value={roe ?? 0.1} min={0} max={0.25} step={0.005} format={(v) => fmtPct(v * 100, 1)} disabled />
              <Slider label="Cost of equity" value={coe} min={0.04} max={0.18} step={0.005} format={(v) => fmtPct(v * 100, 1)} onChange={setCoe} />
              <Slider label="Terminal growth" value={pbTerminalGrowth} min={0} max={0.06} step={0.005} format={(v) => fmtPct(v * 100, 1)} onChange={setPbTerminalGrowth} />
              <Slider label="Book value / share" value={bvps ?? 0} min={0} max={(bvps ?? 50) * 2} step={1} format={(v) => fmtCurrency(v)} disabled />
            </div>
            <ValuationResult intrinsic={pbResult.intrinsicValuePerShare} price={price} verdict={verdict} justifiedPB={pbResult.justifiedPB} />
          </div>
        ) : (
          <ErrorBanner message="Not enough balance-sheet data to run the Justified P/B model for this company." />
        )
      ) : dcfResult ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-4">
            <Slider label="FCF growth (5 yr)" value={dcfGrowth} min={0} max={0.2} step={0.005} format={(v) => fmtPct(v * 100, 1)} onChange={setDcfGrowth} />
            <Slider label="WACC (discount rate)" value={wacc} min={0.04} max={0.18} step={0.005} format={(v) => fmtPct(v * 100, 1)} onChange={setWacc} />
            <Slider label="Terminal growth" value={terminalGrowth} min={0} max={0.05} step={0.005} format={(v) => fmtPct(v * 100, 1)} onChange={setTerminalGrowth} />
            <div className="text-xs text-ink-muted font-data">
              Base FCF: {fmtCompact(fcf)} · Shares: {shares ? fmtNum(shares, 0) : '—'}
            </div>
          </div>
          <ValuationResult intrinsic={dcfResult.intrinsicValuePerShare} price={price} verdict={verdict} totalValue={dcfResult.totalValue} />
        </div>
      ) : (
        <ErrorBanner message="Not enough cash-flow data to run a DCF for this company. Free cash flow or shares outstanding may be missing in EDGAR." />
      )}
    </div>
  );
}

function NewsTab({ news, ticker }: { news: CompanyNewsItem[] | null; ticker: string }) {
  if (news === null) return <ErrorBanner message={`Couldn't load news for ${ticker} right now — try again in a moment.`} />;
  if (news === undefined) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>;
  if (news.length === 0) return <p className="text-sm text-ink-muted">No recent news found for {ticker}.</p>;
  return (
    <div className="space-y-2">
      {news.map((n) => (
        <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="block rounded-card border border-line p-3 hover:border-bull/40 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-sans font-medium text-sm text-ink">{n.headline}</div>
              <div className="text-xs text-ink-muted mt-1 font-data">{n.source} · {fmtDate(new Date(n.datetime * 1000).toISOString())}</div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-1" aria-hidden />
          </div>
        </a>
      ))}
    </div>
  );
}

// ============== Small components ==============
function QuoteMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase text-ink-muted font-data">{label}</div>
      <div className="text-sm font-data text-ink mt-0.5">{value}</div>
    </div>
  );
}

function Slider({
  label, value, min, max, step, format, onChange, disabled,
}: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange?: (v: number) => void; disabled?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-data text-ink-muted">{label}</label>
        <span className="text-sm font-data font-medium text-ink">{format(value)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange?.(parseFloat(e.target.value))}
        className="w-full accent-[rgb(var(--neutral))] disabled:opacity-50"
        aria-label={label}
      />
    </div>
  );
}

function ValuationResult({
  intrinsic, price, verdict, justifiedPB, totalValue,
}: {
  intrinsic: number | null; price: number | null; verdict: Verdict;
  justifiedPB?: number; totalValue?: number;
}) {
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  const tone = verdict === 'Undervalued' ? 'bull' : verdict === 'Overvalued' ? 'bear' : 'neutral';
  const upside = intrinsic != null && price != null && price > 0 ? ((intrinsic - price) / price) * 100 : null;
  return (
    <div className="rounded-card p-5" style={{ background: 'color-mix(in srgb, rgb(var(--neutral)) 6%, transparent)' }}>
      <div className="text-xs uppercase tracking-wide text-ink-muted font-data mb-2">Intrinsic value / share</div>
      <div className="font-data font-bold text-3xl text-ink">{intrinsic != null ? fmtCurrency(intrinsic) : '—'}</div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <Stat label="Current price" value={price != null ? fmtCurrency(price) : '—'} />
        <Stat label="Upside / downside" value={upside != null ? fmtPct(upside) : '—'} tone={tone} />
      </div>
      <div className="mt-4"><Badge tone={tone}>{verdict}</Badge></div>
      {justifiedPB != null && <div className="mt-3 text-xs text-ink-muted font-data">Justified P/B: {fmtRatio(justifiedPB)}</div>}
      {totalValue != null && <div className="mt-1 text-xs text-ink-muted font-data">Implied enterprise value: {fmtCompact(totalValue)}</div>}
    </div>
  );
}

function FactorMini({ label, value, tone }: { label: string; value: string; tone: 'bull' | 'bear' | 'neutral' }) {
  return (
    <div className="surface rounded-card p-3">
      <div className="text-[10px] uppercase tracking-wide text-ink-muted font-data">{label}</div>
      <div className="mt-1.5"><Badge tone={tone}>{value}</Badge></div>
    </div>
  );
}

function FinancialTable({ series }: { series: AnnualDatum[] }) {
  const { fmtCurrency, fmtCompact } = useCurrencyFormatters();
  const rows: { label: string; key: keyof AnnualDatum; format: (n: number | null) => string }[] = [
    { label: 'Revenue', key: 'revenue', format: (n) => fmtCompact(n) },
    { label: 'Net income', key: 'netIncome', format: (n) => fmtCompact(n) },
    { label: 'EPS', key: 'eps', format: (n) => fmtCurrency(n) },
    { label: 'Total assets', key: 'totalAssets', format: (n) => fmtCompact(n) },
    { label: 'Total liabilities', key: 'totalLiabilities', format: (n) => fmtCompact(n) },
    { label: 'Stockholders equity', key: 'equity', format: (n) => fmtCompact(n) },
    { label: 'Operating cash flow', key: 'operatingCashFlow', format: (n) => fmtCompact(n) },
    { label: 'Capex', key: 'capex', format: (n) => fmtCompact(n) },
    { label: 'Free cash flow', key: 'fcf', format: (n) => fmtCompact(n) },
    { label: 'Shares outstanding', key: 'sharesOut', format: (n) => fmtNum(n, 0) },
    { label: 'Dividends / share', key: 'dividends', format: (n) => fmtCurrency(n) },
    { label: 'Net margin %', key: 'netMargin', format: (n) => (n != null ? `${n.toFixed(1)}%` : '—') },
    { label: 'ROE %', key: 'roe', format: (n) => (n != null ? `${n.toFixed(1)}%` : '—') },
    { label: 'ROA %', key: 'roa', format: (n) => (n != null ? `${n.toFixed(1)}%` : '—') },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-data">
        <thead>
          <tr className="border-b border-line">
            <th className="py-1.5 pr-4 text-ink-muted font-medium text-left">Metric</th>
            {series.map((d) => (
              <th key={d.year} className="py-1.5 px-2 text-ink-muted font-medium text-right">{d.year}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-line/50 hover:bg-bull/5">
              <td className="py-1.5 pr-4 text-ink-muted">{row.label}</td>
              {series.map((d) => (
                <td key={d.year} className="py-1.5 px-2 text-right text-ink">{row.format(d[row.key] ?? null)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-0">
      <Skeleton className="h-28 rounded-card rounded-b-none" />
      <div className="flex gap-0">
        <Skeleton className="hidden lg:block w-[200px] rounded-card rounded-t-none" />
        <div className="flex-1 space-y-0">
          <Skeleton className="h-[480px] rounded-card rounded-t-none" />
          <Skeleton className="h-10 rounded-card rounded-t-none" />
          <Skeleton className="h-64 rounded-card rounded-t-none" />
        </div>
      </div>
    </div>
  );
}
