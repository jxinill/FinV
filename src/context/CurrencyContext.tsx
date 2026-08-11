import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { fmtCurrency as fmtCurrencyImpl, fmtCompact as fmtCompactImpl } from '@/lib/format';

export type CurrencyCode = 'USD' | 'EUR' | 'INR';

interface CurrencyState {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  rates: Record<CurrencyCode, number> | null;
  conversionAvailable: boolean;
  convert: (usd: number) => number;
  symbol: string;
}

const SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  INR: '₹',
};

const STORAGE_KEY = 'finverse-currency';
const RATES_KEY = 'finverse-rates';
const RATES_DATE_KEY = 'finverse-rates-date';

const CurrencyContext = createContext<CurrencyState | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'EUR' || saved === 'INR' ? saved : 'USD';
  });
  const [rates, setRates] = useState<Record<CurrencyCode, number> | null>(() => {
    try {
      const raw = localStorage.getItem(RATES_KEY);
      const date = localStorage.getItem(RATES_DATE_KEY);
      if (raw && date) {
        const today = new Date().toISOString().slice(0, 10);
        if (date === today) return JSON.parse(raw);
      }
    } catch {
      // ignore parse errors
    }
    return null;
  });
  const [conversionAvailable, setConversionAvailable] = useState<boolean>(true);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, currency);
  }, [currency]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          'https://api.frankfurter.app/latest?from=USD&to=EUR,INR'
        );
        if (!res.ok) throw new Error('rates fetch failed');
        const data = await res.json();
        if (cancelled) return;
        const r: Record<CurrencyCode, number> = {
          USD: 1,
          EUR: data.rates?.EUR ?? 0,
          INR: data.rates?.INR ?? 0,
        };
        setRates(r);
        setConversionAvailable(true);
        localStorage.setItem(RATES_KEY, JSON.stringify(r));
        localStorage.setItem(
          RATES_DATE_KEY,
          new Date().toISOString().slice(0, 10)
        );
      } catch {
        if (!cancelled) {
          setConversionAvailable(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
  }, []);

  const convert = useCallback(
    (usd: number) => {
      if (currency === 'USD' || !rates) return usd;
      const rate = rates[currency];
      if (!rate || rate <= 0) return usd;
      return usd * rate;
    },
    [currency, rates]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        conversionAvailable,
        convert,
        symbol: SYMBOLS[currency],
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx)
    throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}

/** Returns fmtCurrency and fmtCompact pre-bound to the active currency. */
export function useCurrencyFormatters() {
  const { symbol, convert } = useCurrency();
  return {
    fmtCurrency: (n: number | null | undefined, digits?: number) =>
      fmtCurrencyImpl(n, digits, symbol, convert),
    fmtCompact: (n: number | null | undefined) =>
      fmtCompactImpl(n, symbol, convert),
  };
}
