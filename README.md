# FinVerse

Live demo: https://fin-n5ppe29yd-jxinill.vercel.app/

An equity research platform for US listed stocks. FinVerse brings market data, company filings and macroeconomic indicators into one place, so you can research a company without jumping between websites.

I designed and built FinVerse on my own, from the design system to the data integrations.

## What it does

* Company research for US listed stocks in a single interface
* Live market data from Finnhub
* Company filings from SEC EDGAR
* Macroeconomic indicators from FRED, the Federal Reserve's economic database
* A consistent dark mode design system for colours, type and spacing

## Data sources

| Source | Used for |
| --- | --- |
| Finnhub | Quotes and company market data |
| SEC EDGAR | Official company filings |
| FRED | Macroeconomic data |

## Run it on your own computer

You need Node.js 18 or newer and Git.

git clone https://github.com/jxinill/REPO-NAME.git
cd REPO-NAME
npm install
npm run dev

Then open the local address shown in the terminal.

## API keys

FinVerse needs free API keys from Finnhub and FRED. SEC EDGAR does not need one.

1. Get a free key from finnhub.io and from fred.stlouisfed.org.
2. Copy the file .env.example to .env.
3. Paste your keys into .env, using the variable names listed in .env.example.

Never commit your .env file. It is already listed in .gitignore.

## Built with

Bolt for the first build, then developed further and deployed on Vercel. Written in TypeScript and React.

## About

Built by Jainil Majmundar, BSc Management student at ISCTE Business School, Lisbon.

LinkedIn: https://www.linkedin.com/in/jainilmajmundar

FinVerse is a personal project for research and learning. Nothing in it is financial advice.
