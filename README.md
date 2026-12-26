# LegalCostCalc

Free legal cost calculator for all 50 US states + DC: official court fees and rules, one average hourly lawyer rate per state, and the visitor's own sum of hours x rate + government fee.

**Live**: [legalcostcalc.vercel.app](https://legalcostcalc.vercel.app)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| UI | shadcn/ui + Tailwind CSS |
| Database | Supabase (PostgreSQL + Row Level Security) |
| Hosting | Vercel |

## Features

- **Cost Calculator**: matter + state + hours (or a flat-fee quote); the hourly rate is filled in with the state's average and can be changed
- **416 SEO Pages**: Programmatic landing pages for every state/category combination with Schema.org FAQPage
- **State Comparison**: one matter and one number of hours in two states
- **Legal Disclaimer**: UPL-compliant disclaimers on every page (top + bottom)
- **Accessibility**: WCAG 2.1 AA target, keyboard navigation, focus-visible rings, aria-labels

## Architecture

```
[Browser] -> [Next.js App Router]
                    |
              [API Routes]     <- validation only
                    |
              [Services]       <- business logic
                    |
              [Repositories]   <- data access
                    |
              [Supabase PostgreSQL + RLS]
```

## Getting Started

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in your Supabase URL and keys

# Run development server
npm run dev

# Build for production (generates 416 static pages)
npm run build
```

## Data

- Official figures from court, statute and agency pages, each with its source link and the day it was read (`src/data/state-facts.json`, `src/data/divorce-court-facts.json`; records in `docs/verification/`)
- One average hourly lawyer rate per state from Clio, shown with its credit; no table or download of the rates
- No modeled totals and no figures from commercial price guides

## URL Structure

- `/` — Home page with calculator
- `/[state]/[category]-cost` — SEO landing page (e.g., `/california/divorce-cost`)
- `/compare` — State comparison tool
- `/api/costs?category=X&state=XX` — rate and government fees for one pair
- `/legal-cost-statistics` with `data.json` and `data.csv` — official figures by state
- `/api/costs/compare?states=CA,TX&category=divorce` — Comparison API

## Legal

This tool provides general cost information for informational purposes only. It is NOT legal advice. Costs vary significantly based on individual circumstances. Consult a licensed attorney in your jurisdiction for specific guidance.

## License

MIT
