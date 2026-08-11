import { Link } from 'react-router-dom';
import { ArrowLeft, GraduationCap, BarChart3, Database, LineChart } from 'lucide-react';
import { Card, SectionTitle } from '@/components/ui';
import { Reveal } from '@/components/Reveal';

export function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to home
      </Link>

      <header className="text-center py-4">
        <Reveal>
          <div className="inline-flex items-center gap-2 text-bull mb-3">
            <GraduationCap className="w-7 h-7" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h1 className="font-sans font-bold text-3xl text-ink">About FinVerse</h1>
        </Reveal>
        <Reveal delay={160}>
          <p className="text-sm text-ink-muted mt-2 max-w-xl mx-auto">
            A multi-factor US equity research platform built for learners.
          </p>
        </Reveal>
      </header>

      <Reveal>
        <Card className="p-6 space-y-4">
          <SectionTitle sub="The project">Why FinVerse exists</SectionTitle>
          <p className="text-sm text-ink-muted leading-relaxed">
            FinVerse was built to make serious equity research approachable. Professional terminals are expensive and opaque;
            free screeners show you numbers without explaining what they mean. FinVerse bridges that gap — it pulls real
            SEC filings, macro data, and live market quotes into a clean interface, then explains every metric in plain
            English so you can learn the mechanics of investing while you research.
          </p>
          <p className="text-sm text-ink-muted leading-relaxed">
            The platform centers on three investing factors — <span className="text-ink font-medium">valuation</span>,
            <span className="text-ink font-medium"> quality</span>, and
            <span className="text-ink font-medium"> momentum</span>. Each stock page walks through a DCF model, a justified
            P/B model, profitability and growth ratios, and price momentum — not as a black-box score, but as
            transparent calculations you can inspect and adjust.
          </p>
        </Card>
      </Reveal>

      <Reveal delay={100}>
        <Card className="p-6 space-y-4">
          <SectionTitle sub="Where the numbers come from">Data sources</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DataSource
              icon={<Database className="w-5 h-5 text-bull" />}
              title="SEC EDGAR"
              desc="Financial statements — balance sheet, income statement, cash flows — filed by public US companies."
            />
            <DataSource
              icon={<BarChart3 className="w-5 h-5 text-bull" />}
              title="FRED"
              desc="Macroeconomic indicators from the Federal Reserve — risk-free rates, GDP, inflation, and more."
            />
            <DataSource
              icon={<LineChart className="w-5 h-5 text-bull" />}
              title="Finnhub"
              desc="Real-time and delayed stock quotes, company profiles, and market caps."
            />
            <DataSource
              icon={<LineChart className="w-5 h-5 text-bull" />}
              title="TradingView"
              desc="Interactive price charts embedded directly into each stock page."
            />
          </div>
        </Card>
      </Reveal>

      <Reveal delay={200}>
        <Card className="p-6">
          <SectionTitle sub="A learning tool, not financial advice">Educational by design</SectionTitle>
          <p className="text-sm text-ink-muted leading-relaxed">
            Every model on FinVerse — DCF, justified P/B, factor scores — is intentionally simplified to teach the
            underlying mechanics. They are not meant to produce actionable price targets. Small changes in assumptions
            (growth rate, discount rate, terminal value) can dramatically shift outputs. Always do your own research
            and consult a licensed advisor before making investment decisions. See the{' '}
            <Link to="/disclaimer" className="text-bull hover:underline">disclaimer</Link> for the full terms.
          </p>
        </Card>
      </Reveal>
    </div>
  );
}

function DataSource({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-card border border-line">
      <span className="mt-0.5">{icon}</span>
      <div>
        <p className="font-data font-medium text-sm text-ink">{title}</p>
        <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
