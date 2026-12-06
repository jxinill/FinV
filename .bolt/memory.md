# Project memory

## Product intent & audience

- Stock-market analysis web app targeting retail investors researching US-listed companies.
- Features: company search, stock quotes, historical price charts (1D–MAX), company financials, peer/related-company lists, company news, macro dashboard (GDP, CPI, Fed Funds rate), and filings-based risk flags (red/yellow/green).

## Brand personality & voice

- Production-grade finance tool: trustworthy, data-focused, clear explanations for non-expert users.

## Visual design & UX direction

- Built with Vite + React (JSX), Tailwind CSS, Lucide React icons.
- Macro data presented on a dedicated Macro page; risk indicators surfaced visually via color-coded flags on a recent-filings scan.

## Decisions, constraints & rationale

- Architecture: all external APIs proxied through serverless (Supabase edge) functions so secret API keys never reach the browser.
- Integrations:
  - Finnhub — quotes, company profiles, peers, company news.
  - SEC EDGAR — company list for search, reported financials, recent-filings scan for risk flags.
  - FRED — macro indicators (GDP growth, CPI, Federal Funds rate).
  - Yahoo Finance — historical price series across all chart ranges.
- Client-side caching of API responses for repeat views to reduce data usage.

## Open questions & assumptions

- Cache TTLs and per-provider rate limits are not yet documented.
- Risk-flag thresholds (red/yellow/green logic) may need tuning; rules not recorded here.