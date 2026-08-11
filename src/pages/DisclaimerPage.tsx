import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Card, SectionTitle } from '@/components/ui';
import { Reveal } from '@/components/Reveal';

export function DisclaimerPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to home
      </Link>

      <Reveal>
        <header className="text-center py-4">
          <div className="inline-flex items-center gap-2 text-bear mb-3">
            <ShieldAlert className="w-6 h-6" aria-hidden />
          </div>
          <h1 className="font-sans font-bold text-3xl text-ink">Disclaimer & Terms of Use</h1>
        </header>
      </Reveal>

      <Reveal delay={100}>
        <Card className="p-6 space-y-5">
        <SectionTitle sub="Last updated July 2026">
          Educational project — not financial advice
        </SectionTitle>

        <div className="space-y-4 text-sm text-ink-muted leading-relaxed">
          <p>
            <span className="text-ink font-medium">FinVerse is an educational project.</span> It is
            not a registered investment advisor, broker-dealer, or financial analyst. Nothing on
            this site constitutes investment, financial, legal, or tax advice. All content is
            provided for informational and educational purposes only.
          </p>
          <p>
            <span className="text-ink font-medium">Data may be inaccurate or delayed.</span> Stock
            prices, financial statements, macroeconomic indicators, and company filings are sourced
            from third-party APIs (SEC EDGAR, FRED, Finnhub) and may be delayed, incomplete, or
            contain errors. Never rely solely on this site for investment decisions.
          </p>
          <p>
            <span className="text-ink font-medium">Valuation models are estimates.</span> The DCF
            and justified P/B models use simplified assumptions and are intended to teach the
            mechanics of valuation — not to produce actionable price targets. Small changes in
            inputs (growth rate, discount rate, terminal value) can dramatically change the output.
          </p>
          <p>
            <span className="text-ink font-medium">No warranty.</span> FinVerse is provided "as is"
            without warranty of any kind, express or implied. The authors are not liable for any
            losses or damages arising from the use of this site or its content.
          </p>
          <p>
            <span className="text-ink font-medium">Always do your own research.</span> Consult a
            licensed financial advisor before making any investment decisions. Past performance is
            not indicative of future results.
          </p>
        </div>
      </Card>
      </Reveal>
    </div>
  );
}
