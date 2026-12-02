# Project architecture

- **Frontend:** Next.js App Router page with a responsive assessment form, dashboard and browser-local history.
- **Calculation layer:** `lib/calculations.ts` computes one-time startup costs, monthly operating costs, profit, margin, annual ROI, payback and a weighted feasibility indicator.
- **API:** assessment validation/calculation, health status and optional Gemini recommendation route.
- **Persistence:** browser localStorage by default. Optional Supabase schema is included as a starting point.
- **Scoring:** investment readiness 25%, demand 25%, profitability 20%, competition 15%, risk 15%.

The calculation score is explainable and deterministic. Market inputs are provided by the user. It is not a trained ML prediction and does not use live market feeds.
