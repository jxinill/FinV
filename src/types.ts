// Shared types for FinVerse

export interface TickerEntry {
  cik_str: number;
  ticker: string;
  title: string;
  exchange?: string;
}

export interface CompanyRef {
  cik: string; // 10-digit zero-padded
  ticker: string;
  title: string;
  exchange?: string;
}

export interface Quote {
  c: number;   // current price
  d: number;   // change $
  dp: number | null; // change %
  h: number;   // day high
  l: number;   // day low
  o: number;   // day open
  pc: number;  // previous close
}

export interface ConceptValue {
  val: number;
  end: string;
  fy: string;
  fp: string;
  form: string;
}

export interface CompanyFacts {
  cik: number;
  entityName: string;
  revenues?: ConceptValue[];
  netIncome?: ConceptValue[];
  eps?: ConceptValue[];
  totalAssets?: ConceptValue[];
  totalLiabilities?: ConceptValue[];
  equity?: ConceptValue[];
  operatingCashFlow?: ConceptValue[];
  capex?: ConceptValue[];
  sharesOut?: ConceptValue[];
  dividends?: ConceptValue[];
  goodwill?: ConceptValue[];
}

export interface AnnualDatum {
  year: number;
  revenue: number | null;
  netIncome: number | null;
  eps: number | null;
  totalAssets: number | null;
  totalLiabilities: number | null;
  equity: number | null;
  operatingCashFlow: number | null;
  capex: number | null;
  sharesOut: number | null;
  dividends: number | null;
  fcf: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  roa: number | null;
}

export interface FilingFlag {
  type: 'green' | 'yellow' | 'red';
  title: string;
  detail: string;
  form: string;
  filed: string;
  url: string;
}

export interface MacroSeries {
  id: string;
  label: string;
  value: number | null;
  unit: string;
  sourceUrl: string;
  observations: { date: string; value: number | null }[];
}

export interface FactorScores {
  momentum: number;
  value: number;
  quality: number;
  lowVolatility: number;
  composite: number;
}

export interface CompanyProfile {
  name: string;
  ticker: string;
  exchange: string;
  finnhubIndustry: string;
  marketCapitalization: number | null;
  shareOutstanding: number | null;
  employeeTotal: number | null;
  country: string;
  address: string;
  phone: string;
  weburl: string;
  logo: string;
}

export interface CompanyNewsItem {
  id: number;
  headline: string;
  source: string;
  datetime: number;
  url: string;
  summary: string;
}
