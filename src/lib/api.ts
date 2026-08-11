import type {
  CompanyFacts,
  CompanyRef,
  ConceptValue,
  FilingFlag,
  MacroSeries,
  Quote,
  TickerEntry,
  AnnualDatum,
  CompanyProfile,
  CompanyNewsItem,
} from '@/types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const headers: Record<string, string> = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  apikey: SUPABASE_ANON_KEY,
};

// ---------- Simple TTL cache ----------
const cache = new Map<string, { ts: number; ttl: number; data: unknown }>();

function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > hit.ttl) { cache.delete(key); return null; }
  return hit.data as T;
}

function setCached<T>(key: string, data: T, ttl: number) {
  cache.set(key, { ts: Date.now(), ttl, data });
}

export function clearApiCache() {
  cache.clear();
  tickerUniverse = null;
}

async function edgeFetch(fn: string, path: string, search?: string): Promise<Response> {
  const url = `${SUPABASE_URL}/functions/v1/${fn}${path}${search ? `?${search}` : ''}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Edge ${fn} returned ${res.status}`);
  return res;
}

// ---------- Ticker universe (SEC company_tickers_exchange.json — major US exchanges only) ----------
let tickerUniverse: TickerEntry[] | null = null;

// Exchanges to include; OTC / pink-sheet / Cboe-only tickers are excluded
const MAJOR_EXCHANGES = new Set(['Nasdaq', 'NYSE', 'NYSE MKT', 'NYSE ARCA']);

// Normalise exchange label for display
function normaliseExchange(raw: string): string {
  if (raw === 'Nasdaq') return 'NASDAQ';
  if (raw === 'NYSE MKT') return 'NYSE AMEX';
  return raw; // NYSE, NYSE ARCA kept as-is
}

export async function getTickerUniverse(): Promise<TickerEntry[]> {
  if (tickerUniverse) return tickerUniverse;
  const cached = getCached<TickerEntry[]>('tickers');
  if (cached) { tickerUniverse = cached; return cached; }
  try {
    const res = await edgeFetch('sec-api', '/files/company_tickers_exchange.json');
    const raw = (await res.json()) as {
      fields: string[];
      data: Array<[number, string, string, string]>;
    };
    // fields order: cik, name, ticker, exchange
    const list: TickerEntry[] = [];
    for (const [cik_str, title, ticker, exchange] of raw.data) {
      if (!MAJOR_EXCHANGES.has(exchange)) continue;
      list.push({
        cik_str,
        ticker: ticker.toUpperCase(),
        title,
        exchange: normaliseExchange(exchange),
      });
    }
    tickerUniverse = list;
    setCached('tickers', list, 24 * 60 * 60 * 1000);
    return list;
  } catch {
    throw new Error("Couldn't load the company list right now — try again in a moment.");
  }
}

// ---------- Search ----------
export interface SearchResult {
  ticker: string;
  title: string;
  cik: string;
  exchange: string;
}

export async function searchCompanies(query: string, limit = 8): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const universe = await getTickerUniverse();
  const starts: SearchResult[] = [];
  const contains: SearchResult[] = [];
  for (const e of universe) {
    const t = e.ticker.toLowerCase();
    const title = e.title.toLowerCase();
    const cik = String(e.cik_str).padStart(10, '0');
    const hit = t.includes(q) || title.includes(q);
    if (!hit) continue;
    const result: SearchResult = {
      ticker: e.ticker,
      title: e.title,
      cik,
      exchange: e.exchange ?? 'US',
    };
    if (t.startsWith(q) || title.startsWith(q)) starts.push(result);
    else contains.push(result);
    if (starts.length + contains.length >= limit * 3) break;
  }
  return [...starts, ...contains].slice(0, limit);
}

export async function lookupByTicker(ticker: string): Promise<CompanyRef | null> {
  const universe = await getTickerUniverse();
  const t = ticker.toUpperCase();
  const found = universe.find((e) => e.ticker === t);
  if (!found) return null;
  return {
    cik: String(found.cik_str).padStart(10, '0'),
    ticker: found.ticker,
    title: found.title,
    exchange: found.exchange,
  };
}

// ---------- Finnhub quote (60s cache) ----------
export async function getQuote(ticker: string): Promise<Quote> {
  const key = `quote:${ticker}`;
  const cached = getCached<Quote>(key);
  if (cached) return cached;
  const res = await edgeFetch('finnhub-api', '/quote', `symbol=${encodeURIComponent(ticker)}`);
  const data = (await res.json()) as Quote;
  if (data.c === 0 && data.pc === 0) {
    throw new Error(`Couldn't load ${ticker} right now — try again in a moment.`);
  }
  setCached(key, data, 60 * 1000);
  return data;
}

// ---------- SEC EDGAR company facts ----------
export async function getCompanyFacts(cik: string): Promise<CompanyFacts> {
  const key = `facts:${cik}`;
  const cached = getCached<CompanyFacts>(key);
  if (cached) return cached;
  const res = await edgeFetch('sec-api', `/api/xbrl/companyfacts/CIK${cik}.json`);
  const raw = (await res.json()) as {
    cik: number;
    entityName: string;
    facts: { 'us-gaap'?: Record<string, { units?: Record<string, ConceptValue[]> }> };
  };
  const gaap = raw.facts?.['us-gaap'] ?? {};
  const pick = (concept: string): ConceptValue[] | undefined => {
    const entry = gaap[concept];
    if (!entry?.units) return undefined;
    return entry.units['USD'] ?? entry.units['shares'] ?? entry.units['USD-per-shares'];
  };
  const facts: CompanyFacts = {
    cik: raw.cik,
    entityName: raw.entityName,
    revenues: pick('Revenues') ?? pick('RevenueFromContractWithCustomerExcludingAssessedTax'),
    netIncome: pick('NetIncomeLoss'),
    eps: pick('EarningsPerShareBasic') ?? pick('EarningsPerShareDiluted'),
    totalAssets: pick('Assets'),
    totalLiabilities: pick('Liabilities'),
    equity: pick('StockholdersEquity') ?? pick('EntityStockholdersEquity'),
    operatingCashFlow: pick('NetCashProvidedByUsedInOperatingActivities'),
    capex: pick('PaymentsToAcquirePropertyPlantAndEquipment') ?? pick('PaymentsForCapitalImprovements'),
    sharesOut: pick('CommonStockSharesOutstanding') ?? pick('EntityCommonStockOutstanding'),
    dividends: pick('CommonStockDividendsPerShareDeclared') ?? pick('CommonStockDividendsPerShareCashPaid'),
    goodwill: pick('Goodwill'),
  };
  setCached(key, facts, 30 * 60 * 1000);
  return facts;
}

export function buildAnnualSeries(facts: CompanyFacts): AnnualDatum[] {
  const byYear = (vals?: ConceptValue[]): Map<number, number> => {
    const m = new Map<number, number>();
    if (!vals) return m;
    for (const v of vals) {
      if (v.fp !== 'FY') continue;
      const yr = parseInt(v.fy, 10);
      if (Number.isNaN(yr)) continue;
      m.set(yr, v.val);
    }
    return m;
  };
  const rev = byYear(facts.revenues);
  const ni = byYear(facts.netIncome);
  const eps = byYear(facts.eps);
  const ta = byYear(facts.totalAssets);
  const tl = byYear(facts.totalLiabilities);
  const eq = byYear(facts.equity);
  const ocf = byYear(facts.operatingCashFlow);
  const capex = byYear(facts.capex);
  const shares = byYear(facts.sharesOut);
  const div = byYear(facts.dividends);
  const years = new Set<number>([...rev.keys(), ...ni.keys(), ...ta.keys(), ...eq.keys(), ...ocf.keys()]);
  const sorted = [...years].sort((a, b) => a - b).slice(-5);
  return sorted.map((year) => {
    const revenue = rev.get(year) ?? null;
    const netIncome = ni.get(year) ?? null;
    const totalAssets = ta.get(year) ?? null;
    const totalLiabilities = tl.get(year) ?? null;
    const equity = eq.get(year) ?? null;
    const operatingCashFlow = ocf.get(year) ?? null;
    const capexVal = capex.get(year) ?? null;
    const fcf = operatingCashFlow != null && capexVal != null ? operatingCashFlow + capexVal : null;
    return {
      year, revenue, netIncome,
      eps: eps.get(year) ?? null,
      totalAssets, totalLiabilities, equity, operatingCashFlow,
      capex: capexVal, sharesOut: shares.get(year) ?? null,
      dividends: div.get(year) ?? null, fcf, grossMargin: null,
      netMargin: netIncome != null && revenue != null && revenue !== 0 ? (netIncome / revenue) * 100 : null,
      roe: netIncome != null && equity != null && equity !== 0 ? (netIncome / equity) * 100 : null,
      roa: netIncome != null && totalAssets != null && totalAssets !== 0 ? (netIncome / totalAssets) * 100 : null,
    };
  });
}

// ---------- SEC filing flags ----------
export async function getFilingFlags(ticker: string, cik: string): Promise<FilingFlag[]> {
  const key = `flags:${cik}`;
  const cached = getCached<FilingFlag[]>(key);
  if (cached) return cached;
  try {
    const flags: FilingFlag[] = [];
    const terms = [
      { q: `"insider selling" OR "Section 16"`, type: 'yellow' as const, title: 'Insider activity flagged', detail: 'Recent filings mention insider transactions or Section 16 ownership changes.' },
      { q: `"pending litigation" OR "material litigation"`, type: 'red' as const, title: 'Pending litigation', detail: 'Filings reference pending or material litigation that could impact the company.' },
      { q: `"risk factors" "recession" OR "inflation" OR "supply chain"`, type: 'yellow' as const, title: 'New risk-factor language', detail: 'Recent risk-factor filings cite macro or supply-chain pressures.' },
    ];
    for (const term of terms) {
      try {
        const sres = await edgeFetch(
          'sec-api', '/LATEST/search-index',
          `q=${encodeURIComponent(term.q)}&dateRange=custom&startdt=${new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10)}&enddt=${new Date().toISOString().slice(0, 10)}&forms=10-K,10-Q&cik=${cik}`
        );
        const sdata = await sres.json();
        const hits = (sdata?.hits?.hits ?? []) as Array<{ _id: string; _source: { form_type?: string; file_date?: string } }>;
        if (hits.length > 0) {
          const top = hits[0];
          const form = top._source?.form_type ?? '10-K';
          const filed = top._source?.file_date ?? '';
          flags.push({ type: term.type, title: term.title, detail: term.detail, form, filed, url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=${form}` });
        }
      } catch { /* skip individual term failures */ }
    }
    if (!flags.some((f) => f.type === 'red')) {
      flags.push({ type: 'green', title: 'No material litigation flagged', detail: 'A scan of recent 10-K and 10-Q filings found no explicit pending-material-litigation language.', form: '10-K', filed: '', url: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=10-K` });
    }
    setCached(key, flags, 30 * 60 * 1000);
    return flags;
  } catch {
    throw new Error(`Couldn't load filing flags for ${ticker} right now — try again in a moment.`);
  }
}

// ---------- FRED macro ----------
const FRED_SERIES: Record<string, { label: string; unit: string }> = {
  A191RL1Q225SBEA: { label: 'GDP Growth (quarterly, annualized)', unit: '%' },
  CPIAUCSL: { label: 'Inflation (CPI, headline)', unit: 'index' },
  FEDFUNDS: { label: 'Federal Funds Rate', unit: '%' },
};

export async function getMacroSeries(seriesId: string): Promise<MacroSeries> {
  const key = `fred:${seriesId}`;
  const cached = getCached<MacroSeries>(key);
  if (cached) return cached;
  const meta = FRED_SERIES[seriesId];
  const res = await edgeFetch('fred-api', `/series/observations`, `series_id=${seriesId}&limit=12&sort_order=desc`);
  const data = (await res.json()) as { observations: { date: string; value: string }[] };
  const observations = data.observations.map((o) => ({ date: o.date, value: o.value === '.' ? null : parseFloat(o.value) }));
  const latest = observations.find((o) => o.value != null);
  const series: MacroSeries = { id: seriesId, label: meta?.label ?? seriesId, value: latest?.value ?? null, unit: meta?.unit ?? '', sourceUrl: `https://fred.stlouisfed.org/series/${seriesId}`, observations };
  setCached(key, series, 15 * 60 * 1000);
  return series;
}

export async function getAllMacro(): Promise<MacroSeries[]> {
  const ids = Object.keys(FRED_SERIES);
  const results = await Promise.allSettled(ids.map((id) => getMacroSeries(id)));
  return results.filter((r): r is PromiseFulfilledResult<MacroSeries> => r.status === 'fulfilled').map((r) => r.value);
}

export interface MacroRegime { label: string; tone: 'bull' | 'bear' | 'neutral'; summary: string; }

export function deriveRegime(series: MacroSeries[]): MacroRegime {
  const find = (id: string) => series.find((s) => s.id === id);
  const gdp = find('A191RL1Q225SBEA');
  const cpi = find('CPIAUCSL');
  const fed = find('FEDFUNDS');
  const g = gdp?.value ?? 0;
  const inflationYoY = (() => {
    if (!cpi) return 0;
    const obs = cpi.observations.filter((o) => o.value != null);
    if (obs.length < 13) return 0;
    return (((obs[0].value as number) - (obs[12].value as number)) / (obs[12].value as number)) * 100;
  })();
  const ffr = fed?.value ?? 0;
  if (g >= 2 && inflationYoY <= 3) return { label: 'Expansionary — Goldilocks', tone: 'bull', summary: `GDP is growing at ${g.toFixed(1)}% with contained inflation (~${inflationYoY.toFixed(1)}%). A constructive backdrop for equities, though the Fed funds rate at ${ffr.toFixed(1)}% remains a watch item.` };
  if (g < 0) return { label: 'Contractionary — Recession risk', tone: 'bear', summary: `GDP contracted at ${g.toFixed(1)}%. With inflation near ${inflationYoY.toFixed(1)}% and the Fed funds rate at ${ffr.toFixed(1)}%, the macro backdrop is challenging for risk assets.` };
  return { label: 'Mixed — Transition regime', tone: 'neutral', summary: `GDP growth of ${g.toFixed(1)}% and inflation near ${inflationYoY.toFixed(1)}% with the Fed funds rate at ${ffr.toFixed(1)}% signal a transitioning environment.` };
}

// ---------- Finnhub company profile ----------
export async function getCompanyProfile(ticker: string): Promise<CompanyProfile> {
  const key = `profile:${ticker}`;
  const cached = getCached<CompanyProfile>(key);
  if (cached) return cached;
  const res = await edgeFetch('finnhub-api', '/stock/profile2', `symbol=${encodeURIComponent(ticker)}`);
  const data = (await res.json()) as CompanyProfile;
  if (!data || !data.name) throw new Error(`Couldn't load profile for ${ticker} right now — try again in a moment.`);
  setCached(key, data, 30 * 60 * 1000);
  return data;
}

// ---------- Finnhub company news (last 30 days) ----------
export async function getCompanyNews(ticker: string): Promise<CompanyNewsItem[]> {
  const key = `news:${ticker}`;
  const cached = getCached<CompanyNewsItem[]>(key);
  if (cached) return cached;
  const to = new Date();
  const from = new Date(Date.now() - 30 * 86400000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const res = await edgeFetch('finnhub-api', '/company-news', `symbol=${encodeURIComponent(ticker)}&from=${fmt(from)}&to=${fmt(to)}`);
  const data = (await res.json()) as CompanyNewsItem[];
  if (!Array.isArray(data)) throw new Error(`Couldn't load news for ${ticker} right now — try again in a moment.`);
  const sorted = data.filter((n) => n.headline && n.url).sort((a, b) => b.datetime - a.datetime).slice(0, 12);
  setCached(key, sorted, 15 * 60 * 1000);
  return sorted;
}

// ---------- Yahoo Finance price history (free, no key) ----------
export interface PriceCandle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type Timeframe = '1D' | '1W' | '1M' | '3M' | '1Y' | 'MAX';

const TF_RANGE: Record<Timeframe, string> = {
  '1D': '5d',
  '1W': '5d',
  '1M': '1mo',
  '3M': '3mo',
  '1Y': '1y',
  MAX: 'max',
};

const TF_INTERVAL: Record<Timeframe, string> = {
  '1D': '5m',
  '1W': '15m',
  '1M': '1d',
  '3M': '1d',
  '1Y': '1wk',
  MAX: '1mo',
};

export async function getPriceHistory(
  ticker: string,
  timeframe: Timeframe
): Promise<PriceCandle[]> {
  const key = `price:${ticker}:${timeframe}`;
  const cached = getCached<PriceCandle[]>(key);
  if (cached) return cached;

  const res = await edgeFetch(
    'yahoo-api',
    '',
    `symbol=${encodeURIComponent(ticker)}&range=${TF_RANGE[timeframe]}&interval=${TF_INTERVAL[timeframe]}`
  );
  const data = await res.json();
  const result = data?.chart?.result?.[0];
  if (!result?.timestamp || !result?.indicators?.quote?.[0]) {
    throw new Error('No price data available for this symbol.');
  }
  const ts: number[] = result.timestamp;
  const q = result.indicators.quote[0];
  const candles: PriceCandle[] = [];
  for (let i = 0; i < ts.length; i++) {
    if (q.close[i] == null) continue;
    candles.push({
      date: new Date(ts[i] * 1000).toISOString().slice(0, 10),
      open: q.open[i],
      high: q.high[i],
      low: q.low[i],
      close: q.close[i],
      volume: q.volume[i] ?? 0,
    });
  }
  setCached(key, candles, 15 * 60 * 1000);
  return candles;
}

// ---------- Finnhub peers ----------
export async function getPeers(ticker: string): Promise<string[]> {
  const key = `peers:${ticker}`;
  const cached = getCached<string[]>(key);
  if (cached) return cached;
  const res = await edgeFetch('finnhub-api', '/stock/peers', `symbol=${encodeURIComponent(ticker)}`);
  const data = (await res.json()) as string[];
  if (!Array.isArray(data)) throw new Error(`Couldn't load peers for ${ticker} right now.`);
  const peers = data.filter((s) => s && s !== ticker).slice(0, 4);
  setCached(key, peers, 30 * 60 * 1000);
  return peers;
}
