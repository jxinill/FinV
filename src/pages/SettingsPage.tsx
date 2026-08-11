import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, Monitor, DollarSign, BarChart3, Trash2, RotateCcw, Check } from 'lucide-react';
import { Card, SectionTitle } from '@/components/ui';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';
import { useCurrency, type CurrencyCode } from '@/context/CurrencyContext';
import { useChartInterval, type ChartInterval } from '@/context/ChartIntervalContext';
import { clearApiCache } from '@/lib/api';

const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
];

const THEMES: { mode: ThemeMode; label: string; icon: React.ReactNode; desc: string }[] = [
  { mode: 'dark', label: 'Dark', icon: <Moon className="w-5 h-5" />, desc: 'Default dark background' },
  { mode: 'light', label: 'Light', icon: <Sun className="w-5 h-5" />, desc: 'Light background' },
  { mode: 'system', label: 'System', icon: <Monitor className="w-5 h-5" />, desc: 'Follows your OS preference' },
];

const INTERVALS: { value: ChartInterval; label: string; desc: string }[] = [
  { value: 'D', label: 'Daily', desc: 'One bar per trading day' },
  { value: 'W', label: 'Weekly', desc: 'One bar per week' },
  { value: 'M', label: 'Monthly', desc: 'One bar per month' },
];

export function SettingsPage() {
  const { mode, setMode } = useTheme();
  const { currency, setCurrency, conversionAvailable } = useCurrency();
  const { interval, setInterval } = useChartInterval();
  const [toast, setToast] = useState<string | null>(null);
  const [showReset, setShowReset] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  }

  function handleClearCache() {
    clearApiCache();
    showToast('Cached data cleared');
  }

  function handleReset() {
    localStorage.removeItem('finverse-theme');
    localStorage.removeItem('finverse-currency');
    localStorage.removeItem('finverse-rates');
    localStorage.removeItem('finverse-rates-date');
    localStorage.removeItem('finverse-chart-interval');
    setMode('dark');
    setCurrency('USD');
    setInterval('D');
    setShowReset(false);
    showToast('Settings reset to defaults');
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to home
      </Link>

      <header className="py-2">
        <h1 className="font-sans font-bold text-3xl text-ink">Settings</h1>
        <p className="text-sm text-ink-muted mt-1">Customize how FinVerse looks and behaves. Changes save automatically.</p>
      </header>

      {/* Theme */}
      <Card className="p-6">
        <SectionTitle sub="Choose how FinVerse looks">Theme</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEMES.map((t) => (
            <button
              key={t.mode}
              onClick={() => setMode(t.mode)}
              className={`flex items-start gap-3 p-4 rounded-card border text-left transition-colors ${
                mode === t.mode
                  ? 'border-bull text-ink bg-bull/10'
                  : 'border-line text-ink-muted hover:border-bull/40 hover:text-ink'
              }`}
            >
              <span className={mode === t.mode ? 'text-bull' : 'text-ink-muted'}>{t.icon}</span>
              <span>
                <span className="block font-data font-medium text-sm text-ink">{t.label}</span>
                <span className="block text-xs mt-0.5">{t.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      {/* Currency */}
      <Card className="p-6">
        <SectionTitle sub="All prices are sourced in USD — switching converts display values only">Display Currency</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              onClick={() => setCurrency(c.code)}
              className={`flex items-center gap-3 p-4 rounded-card border transition-colors ${
                currency === c.code
                  ? 'border-bull text-ink bg-bull/10'
                  : 'border-line text-ink-muted hover:border-bull/40 hover:text-ink'
              }`}
            >
              <DollarSign className={`w-5 h-5 ${currency === c.code ? 'text-bull' : 'text-ink-muted'}`} />
              <span>
                <span className="block font-data font-medium text-sm text-ink">{c.code}</span>
                <span className="block text-xs mt-0.5">{c.label} ({c.symbol})</span>
              </span>
            </button>
          ))}
        </div>
        {!conversionAvailable && (
          <p className="text-xs text-ink-muted mt-3">Currency conversion unavailable right now — showing USD values.</p>
        )}
      </Card>

      {/* Chart interval */}
      <Card className="p-6">
        <SectionTitle sub="Sets the default timeframe when you open any stock chart">Default Chart Interval</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {INTERVALS.map((i) => (
            <button
              key={i.value}
              onClick={() => setInterval(i.value)}
              className={`flex items-start gap-3 p-4 rounded-card border text-left transition-colors ${
                interval === i.value
                  ? 'border-bull text-ink bg-bull/10'
                  : 'border-line text-ink-muted hover:border-bull/40 hover:text-ink'
              }`}
            >
              <BarChart3 className={`w-5 h-5 ${interval === i.value ? 'text-bull' : 'text-ink-muted'}`} />
              <span>
                <span className="block font-data font-medium text-sm text-ink">{i.label}</span>
                <span className="block text-xs mt-0.5">{i.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      {/* Data & reset */}
      <Card className="p-6">
        <SectionTitle sub="Clear local caches or restore defaults">Data & Reset</SectionTitle>
        <div className="space-y-3">
          <button
            onClick={handleClearCache}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-card border border-line text-sm font-data text-ink hover:border-bear/40 hover:text-bear transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Clear Cached Data
            <span className="ml-auto text-xs text-ink-muted">Removes cached API responses</span>
          </button>

          <button
            onClick={() => setShowReset(true)}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-card border border-line text-sm font-data text-ink hover:border-bear/40 hover:text-bear transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
            <span className="ml-auto text-xs text-ink-muted">Restores theme, currency, and interval</span>
          </button>
        </div>

        {showReset && (
          <div className="mt-4 p-4 rounded-card border border-bear/30 bg-bear/5">
            <p className="text-sm text-ink mb-3">Reset all settings to default? This will revert theme, currency, and chart interval.</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowReset(false)}
                className="px-4 py-2 rounded-card border border-line text-sm font-data text-ink hover:border-bull/40 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-card border border-bear/40 bg-bear/10 text-bear text-sm font-data hover:bg-bear/20 transition-colors"
              >
                Yes, Reset
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-card border border-bull/40 bg-bull/10 text-ink text-sm font-data shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-bull" />
          {toast}
        </div>
      )}
    </div>
  );
}
