# BizPlan AI — Smart Business Feasibility & Budget Planner

A standalone Smart Management Project for small-business budgeting, financial projections, provisional feasibility scoring and AI-assisted recommendations.

## Run locally
Requires Node.js 22+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Main features
- Business profile and financial input form
- Startup investment and monthly operating cost breakdown
- Monthly and annual profit, profit margin, annual ROI and payback estimate
- Explainable weighted feasibility score with factor breakdown
- Assessment history in browser local storage
- Rule-based recommendations with optional Gemini AI recommendations
- Optional Supabase persistence API and SQL schema
- Responsive dashboard and print-ready report

## Environment
Set `GEMINI_API_KEY` to enable Gemini. Without it, deterministic recommendations are returned. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to enable optional database persistence. Never expose the service-role key to client-side code.

## Important limitations
This is an educational decision-support prototype. Demand, competition and risk values are user-entered assumptions. The feasibility score is a provisional weighted indicator, not a probability of success or validated ML prediction. No live market/rent feeds, verified competitor database, or trained predictive model are included. Add authentication, user ownership and Row Level Security before multi-user production use.

See `docs/` for architecture, user guidance, testing and scope notes.
