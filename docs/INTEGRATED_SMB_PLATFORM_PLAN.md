# SmartManage — Integrated SMB Management Platform

## Product structure
SmartManage combines two user-facing modules: (1) Feasibility Advisor for evaluating a business opportunity and (2) Budget Maker for planning and controlling the project execution budget.

## Existing work to preserve
- Source advisor repository: `Arslan-web-Dev/AI-E-Commerce-Advisor-Auto-Store-Generator`.
- The source repository contains Next.js App Router project intake, business feasibility, market/competitor collection, rent-cache, ML service and advisory APIs, Supabase migrations and owner/admin access foundations.
- Its own delivery baseline marks several data feeds and ML predictions as provisional, synthetic, estimates or incomplete. Integration must preserve those provenance labels and must not claim unavailable features are live.
- The current SPM app's original assessment screen is preserved at `/feasibility` while the integrated advisor pages and APIs are ported and reconciled.

## Budget Maker modules
1. Project portfolio and approved budgets.
2. Team/resource planning with roles, monthly rates and allocation percentages.
3. Task/subtask planning with assignment, status, effort and due dates.
4. Expense ledger for one-time and recurring costs.
5. Budget control: approved budget, actual recorded expenses, remaining balance and utilization.
6. Reports and CSV export; PDF/print reporting.
7. Forecasting and contingency planning as a later workstream.

## Accounting rules
- PKR is the canonical currency and is stored as integer rupees.
- Recorded expenses are actual cash spending.
- Team monthly run-rate and task effort costs are estimates, not automatically added to actual expenses.
- The system must prevent double-counting labor when payroll expenses are entered.
- Budget remaining = approved budget - recorded actual expenses.
- Forecasts must be labeled estimates and show their assumptions.

## Current implementation stage
- Initial workspace navigation and Budget Maker user workflows are introduced on branch `feature/integrated-smb-management`.
- A Supabase migration establishes owner-scoped project, member, task and expense tables with RLS.
- The first Budget Maker UI currently persists demo workspace data in browser local storage. This is a demonstration mode, not multi-user production persistence.
- Next: integrate Supabase Auth/session and database CRUD, import the source advisor's authenticated project wizard and feasibility APIs, then run build, lint, route, RLS and workflow verification.

## Acceptance gates
- A signed-in owner can create, update and delete only their own projects, team members, tasks and expenses.
- An owner can demonstrate a complete project workflow from approved budget to task assignment and expense entry.
- All dashboard totals reconcile to the underlying ledger and clearly distinguish actuals from estimates.
- The advisor workflow retains data provenance and limitation labels from its source repository.
- Build/lint and functional tests pass before merge to main.
