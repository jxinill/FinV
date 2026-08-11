import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ShieldCheck, FileWarning, ArrowRight, ExternalLink } from 'lucide-react';
import { Card, SectionTitle, Badge, Skeleton, ErrorBanner } from '@/components/ui';
import { TickRing } from '@/components/BrandMotifs';
import { Reveal } from '@/components/Reveal';
import { getFilingFlags, lookupByTicker } from '@/lib/api';
import { getLastSearchedTicker } from '@/pages/LearnPage';
import { fmtDate } from '@/lib/format';
import type { FilingFlag } from '@/types';

export function LegalPage() {
  const [ticker, setTicker] = useState<string | null>(null);
  const [flags, setFlags] = useState<FilingFlag[] | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = getLastSearchedTicker();
    setTicker(t);
    if (!t) {
      setFlags(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setError(null);
      try {
        const ref = await lookupByTicker(t);
        if (!ref || cancelled) {
          setFlags(null);
          return;
        }
        const f = await getFilingFlags(ref.ticker, ref.cik);
        if (!cancelled) setFlags(f);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Couldn't load filing flags right now.");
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
          <div className="inline-flex items-center gap-2 text-bear mb-3">
            <ShieldAlert className="w-6 h-6" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h1 className="font-sans font-bold text-3xl text-ink">Legal & risk flags</h1>
        </Reveal>
        <Reveal delay={160}>
          <p className="text-ink-muted mt-3 max-w-2xl mx-auto">
            A scan of recent SEC filings for risk language — insider activity, pending litigation, and new risk-factor wording.
          </p>
        </Reveal>
      </header>

      {!ticker ? (
        <Reveal>
          <Card className="p-8 text-center">
          <p className="text-ink-muted mb-4">Search a company on the home page to scan its filings for risk flags.</p>
          <Link to="/" className="inline-flex items-center gap-1.5 text-ink hover:text-bull">
            Search a company <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </Card>
        </Reveal>
      ) : error ? (
        <ErrorBanner message={error} />
      ) : flags === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : flags === null || flags.length === 0 ? (
        <Reveal>
          <Card className="p-6">
          <ErrorBanner message="No filing data available for this company right now." />
        </Card>
        </Reveal>
      ) : (
        <>
          <Reveal>
            <Card className="p-5">
            <SectionTitle sub={`Risk-flag scan for ${ticker} from SEC EDGAR full-text search.`}>
              Filing flags
            </SectionTitle>
            <div className="space-y-3">
              {flags.map((f, i) => (
                <FlagRow key={i} flag={f} />
              ))}
            </div>
          </Card>
        </Reveal>

          <Reveal delay={120}>
          <Card className="p-5">
            <SectionTitle sub="How to read these flags">
              What the colors mean
            </SectionTitle>
            <ul className="space-y-3 text-sm text-ink-muted">
              <li className="flex items-start gap-2">
                <Badge tone="bull">Green</Badge>
                <span>No material risk language detected in recent filings — a clean read, not a guarantee.</span>
              </li>
              <li className="flex items-start gap-2">
                <Badge tone="neutral">Yellow</Badge>
                <span>Watch items — insider activity, new risk-factor wording, or macro pressures mentioned. Worth a closer look, not necessarily a problem.</span>
              </li>
              <li className="flex items-start gap-2">
                <Badge tone="bear">Red</Badge>
                <span>Explicit material risk language — pending or material litigation cited in filings. Investigate before acting.</span>
              </li>
            </ul>
          </Card>
          </Reveal>
        </>
      )}
    </div>
  );
}

function FlagRow({ flag }: { flag: FilingFlag }) {
  const tone = flag.type === 'green' ? 'bull' : flag.type === 'yellow' ? 'neutral' : 'bear';
  const Icon = flag.type === 'green' ? ShieldCheck : flag.type === 'yellow' ? FileWarning : ShieldAlert;
  return (
    <div
      className="rounded-card border p-4 flex items-start gap-3"
      style={{
        borderColor: `color-mix(in srgb, rgb(var(--${tone === 'bull' ? 'bull' : tone === 'bear' ? 'bear' : 'neutral'})) 40%, rgb(var(--line)))`,
        background: `color-mix(in srgb, rgb(var(--${tone === 'bull' ? 'bull' : tone === 'bear' ? 'bear' : 'neutral'})) 5%, transparent)`,
      }}
    >
      <Icon
        className="w-5 h-5 shrink-0 mt-0.5"
        style={{ color: `rgb(var(--${tone === 'bull' ? 'bull' : tone === 'bear' ? 'bear' : 'neutral'}))` }}
        aria-hidden
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-sans font-semibold text-ink text-sm">{flag.title}</span>
          <Badge tone={tone}>{flag.type === 'green' ? 'Green' : flag.type === 'yellow' ? 'Yellow' : 'Red'}</Badge>
          {flag.form && <span className="text-xs text-ink-muted font-data">{flag.form}</span>}
          {flag.filed && <span className="text-xs text-ink-muted font-data">· {fmtDate(flag.filed)}</span>}
        </div>
        <p className="text-sm text-ink-muted mt-1 leading-relaxed">{flag.detail}</p>
        <a
          href={flag.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-data text-ink-muted hover:text-bull transition-colors mt-2"
        >
          <ExternalLink className="w-3 h-3" aria-hidden />
          View on SEC EDGAR
        </a>
      </div>
    </div>
  );
}
