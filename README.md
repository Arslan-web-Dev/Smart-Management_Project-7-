# BizPlan AI — Smart Business Feasibility & Budget Planner

A standalone Smart Management Project for estimating business costs, profitability, ROI, payback period, and a transparent preliminary feasibility score.

## Features
- Business assessment form with startup investment and monthly operating costs
- Revenue, profit, margin, annual ROI, and payback calculations
- Transparent weighted feasibility score and risk/demand/competition assumptions
- Practical recommendations with deterministic fallback and optional Gemini integration
- Browser assessment history using local storage
- Print-friendly report export
- Optional Supabase persistence schema and API endpoints

## Tech stack
- Next.js App Router, React, TypeScript
- Tailwind CSS
- Next.js Route Handlers
- Optional Supabase REST integration
- Optional Google Gemini API

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Configure `GEMINI_API_KEY` to enable AI-generated recommendations. Without it, the application uses its built-in deterministic recommendation logic. Configure Supabase variables to enable persistence; otherwise assessments remain in browser local storage.

## Important limitations
This is a decision-support prototype, not a guarantee of business success or a regulated financial forecast. Demand, competition, and risk inputs are user assumptions. The feasibility score is provisional and is not a probability. No live market, rent, or competitor data feed and no trained predictive ML model are included.

Before multi-user production deployment, implement user authentication, ownership checks, and Supabase Row Level Security policies.

## Project documentation
- `docs/PROJECT_ARCHITECTURE.md`
- `docs/USER_GUIDE.md`
- `docs/TESTING_REPORT.md`
- `docs/REUSE_AUDIT.md`
- `supabase/schema.sql`
