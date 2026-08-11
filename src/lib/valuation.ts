// Valuation models: 5-year DCF and Justified Price-to-Book
import type { AnnualDatum } from '@/types';

export interface DCFInputs {
  baseFCF: number; // most recent year FCF
  growthRate: number; // annual FCF growth for 5 years (decimal, e.g. 0.08)
  wacc: number; // discount rate (decimal, e.g. 0.09)
  terminalGrowth: number; // perpetual growth (decimal, e.g. 0.025)
  sharesOut: number; // shares outstanding
}

export interface DCFResult {
  intrinsicValuePerShare: number | null;
  projectedFCF: { year: number; fcf: number; discounted: number }[];
  terminalValue: number;
  discountedTerminal: number;
  totalValue: number;
}

export function runDCF(inputs: DCFInputs): DCFResult {
  const { baseFCF, growthRate, wacc, terminalGrowth, sharesOut } = inputs;
  const projectedFCF: { year: number; fcf: number; discounted: number }[] = [];
  let fcf = baseFCF;
  let total = 0;
  const baseYear = new Date().getFullYear();
  for (let i = 1; i <= 5; i++) {
    fcf = fcf * (1 + growthRate);
    const discounted = fcf / Math.pow(1 + wacc, i);
    total += discounted;
    projectedFCF.push({ year: baseYear + i, fcf, discounted });
  }
  const terminalValue = (fcf * (1 + terminalGrowth)) / (wacc - terminalGrowth);
  const discountedTerminal = terminalValue / Math.pow(1 + wacc, 5);
  total += discountedTerminal;
  const intrinsicValuePerShare =
    sharesOut > 0 ? total / sharesOut : null;
  return {
    intrinsicValuePerShare,
    projectedFCF,
    terminalValue,
    discountedTerminal,
    totalValue: total,
  };
}

export interface JustifiedPBInputs {
  roe: number; // return on equity (decimal, e.g. 0.15)
  costOfEquity: number; // (decimal, e.g. 0.10)
  terminalGrowth: number; // sustainable growth (decimal, e.g. 0.03)
  bookValuePerShare: number;
}

export interface JustifiedPBResult {
  justifiedPB: number;
  intrinsicValuePerShare: number;
}

export function runJustifiedPB(inputs: JustifiedPBInputs): JustifiedPBResult {
  const { roe, costOfEquity, terminalGrowth, bookValuePerShare } = inputs;
  const pb = (roe - terminalGrowth) / (costOfEquity - terminalGrowth);
  return {
    justifiedPB: pb,
    intrinsicValuePerShare: pb * bookValuePerShare,
  };
}

export type Verdict = 'Undervalued' | 'Overvalued' | 'Fairly Valued' | 'N/A';

export function verdictFromValue(intrinsic: number | null, price: number | null): Verdict {
  if (intrinsic == null || price == null || price <= 0) return 'N/A';
  const margin = (intrinsic - price) / price;
  if (margin > 0.1) return 'Undervalued';
  if (margin < -0.1) return 'Overvalued';
  return 'Fairly Valued';
}

// Detect if a company is a bank/financial based on balance sheet shape
export function isFinancialCompany(series: AnnualDatum[]): boolean {
  const latest = series[series.length - 1];
  if (!latest) return false;
  // Banks typically have equity much smaller than assets and no meaningful capex/FCF
  const ta = latest.totalAssets;
  const eq = latest.equity;
  const capex = latest.capex;
  if (ta == null || eq == null) return false;
  const leverage = ta / Math.abs(eq);
  return leverage > 8 && (capex == null || capex === 0);
}

// Book value per share estimate: equity / shares
export function bookValuePerShare(series: AnnualDatum[]): number | null {
  const latest = series[series.length - 1];
  if (!latest || !latest.equity || !latest.sharesOut) return null;
  return latest.equity / latest.sharesOut;
}

export function latestFCF(series: AnnualDatum[]): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].fcf != null) return series[i].fcf;
  }
  return null;
}

export function latestSharesOut(series: AnnualDatum[]): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].sharesOut != null) return series[i].sharesOut;
  }
  return null;
}

export function latestROE(series: AnnualDatum[]): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    const roe = series[i].roe;
    if (roe != null) return roe / 100;
  }
  return null;
}
