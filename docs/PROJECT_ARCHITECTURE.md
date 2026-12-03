# Project architecture

SmartManage is a Next.js App Router application with a Supabase-backed multi-user data layer. The UI keeps the original SmartManage visual language while adding authentication, persistent storage, owner isolation and a live dashboard.

## High-level layout

```text
app/
  (auth)/                 login, register, forgot-password, reset-password
  (app)/                  protected layout and application pages
    dashboard/
    budget/
    feasibility/
    assessments/
    settings/
  api/                    authenticated route handlers
  auth/callback/          Supabase email-link callback
  app.css                 application-shell and component styles
  globals.css             existing design tokens and base styles
components/               client views, forms, dialogs and navigation
lib/
  actions/                server actions for auth and settings
  supabase/               browser, server and environment helpers
  budget.ts               budget types and pure calculations
  calculations.ts         feasibility calculations
  dashboard.ts            pure dashboard aggregation
  data.ts                 Supabase row mapping and select strings
  validation.ts           request validation
  api-auth.ts             authenticated API helpers
  rate-limit.ts           AI endpoint rate limiting
  client-api.ts           browser fetch wrapper
proxy.ts                  Next.js session refresh and protected redirects
supabase/
  schema.sql              fresh-project schema
  migrations/             incremental migrations
```

## Rendering model

- Pages under `app/(app)` are protected and rendered dynamically.
- The protected layout verifies the Supabase user on the server and redirects anonymous visitors to `/login`.
- Interactive workspaces (`BudgetWorkspace`, `FeasibilityWorkspace`, `DashboardView`) are client components that call authenticated APIs.
- Auth and settings forms use React server actions, so credentials are handled server-side.
- The landing page checks whether a session exists to show the correct call to action.

## Authentication and session flow

1. `proxy.ts` creates a Supabase server client, refreshes cookies and redirects unauthenticated requests for protected paths.
2. Server components call `supabase.auth.getUser()` before rendering private data or account information.
3. `lib/actions/auth.ts` implements registration, login, logout, forgot-password and reset-password.
4. `/auth/callback` exchanges the email link code for a session cookie and sends the user to the requested safe path.
5. `lib/supabase/server.ts` wires Supabase to Next.js cookies. Session refresh is handled centrally rather than duplicated per page.
6. `safeNextPath()` prevents open redirects after login.

Email confirmation and password reset redirects use the request origin, falling back to `NEXT_PUBLIC_SITE_URL`.

## API and ownership model

Every data route handler follows the same pattern:

1. Parse and validate the request body.
2. Call `requireUser()` and derive the user ID from the verified Supabase session.
3. Insert with `owner_id = userId` or filter reads/updates/deletes by both record ID and owner ID.
4. For child records, verify the parent project belongs to the user before writing.
5. Return a stable JSON shape and a correct HTTP status.
6. Log database errors server-side and return a generic message to the client.

Client components never send a trusted user ID. The server ignores any user ID supplied by the browser.

## Database schema

### Budget Maker

- `budget_projects` — name, client, status, approved budget, dates, owner
- `budget_team_members` — project, name, role, monthly rate, allocation, owner
- `budget_tasks` — project, title, description, assignee, status, estimate, hourly rate, due date, owner
- `budget_expenses` — project, title, category, amount, date, recurring flag, notes, owner

Projects own their child records through cascading foreign keys. Tasks may reference a team member; deleting a member sets the task assignee to `null`.

### Feasibility Advisor

- `assessments` — business name, category, city, input JSON, result JSON, owner, created timestamp

The assessment ownership migration adds `owner_id` and owner-scoped policies. Legacy rows with `owner_id = null` are intentionally invisible under RLS until an administrator assigns an owner.

## Row Level Security

RLS is enabled on all five tables. Policies use `owner_id = auth.uid()` and, for child tables, also verify that the parent project belongs to the same user. RLS is treated as a second line of defence behind authenticated route handlers and is never disabled for application convenience.

## Calculations

`lib/calculations.ts` computes:

- startup cost from shop deposit, renovation, equipment, initial stock and registration
- monthly operating cost from rent, salaries, utilities, inventory, marketing and other expenses
- monthly and annual profit, profit margin, annual ROI and payback period
- a weighted feasibility score using investment readiness, demand, profitability, competition and risk
- rule-based recommendations and disclosed assumptions

`lib/budget.ts` computes project summaries, progress, utilisation and portfolio totals. Actual expenses, team monthly run-rate and task estimates are reported as separate figures.

`lib/dashboard.ts` combines project and assessment records into totals, status breakdowns, recent projects and recent activity. It is a pure module and is covered by unit tests.

## AI recommendations

AI support is optional and server-side only. The endpoint:

- requires an authenticated session
- validates and bounds input
- applies a simple in-memory rate limit
- calls Gemini with a bounded prompt
- accepts structured JSON output
- falls back to deterministic recommendations when the key is missing, the request fails, a rate limit is reached or the response is malformed

The deterministic path is always available, so the product does not depend on an external AI service.

## Error and state handling

- Auth forms show friendly validation and Supabase error messages.
- Protected pages redirect anonymous users to login.
- API failures are surfaced with toasts and inline error panels.
- Dashboard, budget and assessment history include loading and empty states.
- `app/error.tsx` and `app/not-found.tsx` provide application-level fallbacks.
- A configuration notice explains how to add Supabase settings when they are missing.

## Deliberate scope boundaries

- Money is integer PKR; multi-currency is not implemented.
- Team run-rate and task estimates are planning metrics, not ledger expenses.
- Account deletion and complete data export are not automated.
- Legacy assessment rows are not backfilled automatically.
- The feasibility score is deterministic and explainable; it is not a trained ML model.
