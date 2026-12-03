# SmartManage — Business Feasibility & Budget Planner

SmartManage is a multi-user business management workspace for small businesses. It combines a Feasibility Advisor with a Budget Maker, backed by Supabase Auth, PostgreSQL and Row Level Security (RLS).

Users can register, sign in, save private feasibility assessments, manage project budgets, team members, tasks and expenses, and review live dashboard totals. Every record is owned by the authenticated user and protected by database policies.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS import plus the project's existing hand-written component styles
- Supabase Auth, PostgreSQL and Row Level Security through `@supabase/ssr`
- Optional server-side Gemini recommendations with a deterministic fallback

## Main features

### Accounts and security
- Email/password registration and login
- Email confirmation callback
- Forgot-password and reset-password flows
- Persistent cookie sessions refreshed by `proxy.ts`
- Protected application routes and redirect-back-to-login behaviour
- Profile display-name and password updates in Settings
- Sign out from the sidebar
- Server-derived identity for every API request; client-supplied user IDs are never trusted
- Owner-scoped queries and RLS policies on every user table

### Feasibility Advisor
- Business profile and financial assumptions
- Startup cost, monthly operating cost, profit, margin, annual ROI and payback calculations
- Explainable weighted feasibility score
- Rule-based recommendations, with optional Gemini recommendations
- Authenticated assessment history, detail view and delete
- Print-ready assessment report

### Budget Maker
- Project CRUD with approved budget, client, status and date range
- Team-member CRUD with monthly rate and allocation percentage
- Task CRUD with status, assignee, estimate and hourly rate
- Expense CRUD with category, amount, date, recurring flag and notes
- Live budget summary separating actual expenses, team run-rate and task estimates
- Portfolio totals, project progress, reports and CSV export
- Print-ready project report

### Dashboard
- Totals built from the signed-in user's actual database records
- Allocated budget, actual expenses, remaining budget and utilisation
- Team size, monthly run-rate, task progress and task estimate
- Recent projects and recent activity
- Loading, empty, error and success states

## Quick start

Requires Node.js 22 or newer and npm.

```bash
npm install
copy .env.example .env.local
npm run dev
```

On macOS/Linux use `cp .env.example .env.local` instead of `copy`.

Open <http://localhost:3000>.

The app shows a configuration notice until Supabase environment variables are present.

## Supabase setup

### 1. Create a project

Create a Supabase project, then copy the project URL and publishable (or anon) key from the Supabase dashboard.

### 2. Configure environment variables

Set these values in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Optional server-side AI:

```bash
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

Notes:

- Only the URL and publishable key are needed for normal authenticated CRUD. Data access uses the signed-in user's session and RLS.
- `SUPABASE_SERVICE_ROLE_KEY` is not used by the application. Never expose a service-role key through a `NEXT_PUBLIC_*` variable or commit it.
- `.env.local` is git-ignored. `.env.example` contains placeholders only.

### 3. Apply the database schema

Choose one path.

**New Supabase project**

Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor. It creates all tables, indexes, triggers and RLS policies.

**Existing project**

Apply the incremental migrations in `supabase/migrations/` in order:

1. `20261202000000_budget_maker.sql` — creates the four Budget Maker tables and RLS policies.
2. `20261203000000_assessment_ownership.sql` — adds `assessments.owner_id`, its index and owner-scoped RLS policies.

If the Budget Maker migration was already applied, do **not** run it again. Run only the assessment-ownership migration.

The ownership migration is additive: existing legacy assessment rows keep `owner_id = null` and become inaccessible under RLS. To retain a legacy row, an administrator must assign it explicitly in the SQL editor:

```sql
update public.assessments
set owner_id = '<auth-user-uuid>'
where id = '<assessment-uuid>';
```

### 4. Configure Auth URLs

In the Supabase dashboard, set the site URL and redirect allow-list for local and deployed environments. For local development:

- Site URL: `http://localhost:3000`
- Redirect URL: `http://localhost:3000/auth/callback`

Add your production origin and `/auth/callback` path before deploying. Email confirmation and password reset links use `/auth/callback`.

If email confirmation is enabled, register, confirm the email, then sign in. For local-only testing you may disable confirmation in the Supabase Auth settings, but production should keep it enabled.

## Scripts

```bash
npm run dev        # start the development server
npm run lint       # ESLint
npm run typecheck  # generate Next.js route types, then run tsc --noEmit
npm test           # Node test runner with TypeScript type stripping
npm run build      # production build
npm start          # run the production build
```

## API overview

All data APIs require an authenticated Supabase session. Requests without a valid session receive `401`. Validation failures return `400`; missing or foreign-owned records return `404`.

| Method(s) | Route | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/projects` | List or create projects |
| `GET`, `PATCH`, `DELETE` | `/api/projects/:id` | Read, update or delete a project |
| `GET`, `POST` | `/api/team-members` | List or create team members |
| `GET`, `PATCH`, `DELETE` | `/api/team-members/:id` | Read, update or delete a team member |
| `GET`, `POST` | `/api/tasks` | List or create tasks |
| `GET`, `PATCH`, `DELETE` | `/api/tasks/:id` | Read, update or delete a task |
| `GET`, `POST` | `/api/expenses` | List or create expenses |
| `GET`, `PATCH`, `DELETE` | `/api/expenses/:id` | Read, update or delete an expense |
| `GET`, `POST` | `/api/assessments` | List or create assessments |
| `GET`, `DELETE` | `/api/assessments/:id` | Read or delete an assessment |
| `GET` | `/api/dashboard` | Aggregated dashboard data |
| `POST` | `/api/ai-recommendations` | Optional server-side Gemini recommendations |
| `GET` | `/api/health` | Configuration and service status |

Project ownership is checked before creating or updating child records. Database errors are logged server-side and returned to clients as generic messages.

## Data model

- `budget_projects`
- `budget_team_members`
- `budget_tasks`
- `budget_expenses`
- `assessments`

Money is stored as integer PKR amounts. Team monthly run-rate and task estimates are planning figures and are reported separately from actual expenses. All user tables have RLS enabled and owner-scoped policies.

## Security model

1. `proxy.ts` refreshes the Supabase session and redirects anonymous users away from protected pages.
2. The protected app layout verifies the user again with `supabase.auth.getUser()`.
3. API routes call `requireUser()` and use the verified user ID for inserts and owner filters.
4. RLS independently restricts every table to `owner_id = auth.uid()`.
5. Child-record APIs verify the parent project belongs to the user.
6. No service-role key is required for application data access.

## AI recommendations

AI recommendations are optional. When `GEMINI_API_KEY` is configured, the server calls Gemini with validated, bounded input and requests structured JSON output. The endpoint handles rate limits, timeouts and malformed responses by falling back to the deterministic rule-based recommendations. Without a key, the app continues to work with rule-based recommendations only.

## Testing and verification

The repository includes tests for budget calculations, request validation and dashboard aggregation:

```bash
npm test
```

See [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) for the recorded verification commands, results and the live-environment checks that remain pending when Supabase credentials or migrations are unavailable.

## Important limitations

- This is an educational decision-support tool, not a validated financial or ML prediction system.
- Demand, competition and risk values are user-entered assumptions. No live market, rent or competitor feed is connected.
- The feasibility score is a provisional weighted indicator, not a probability of success.
- Account deletion and full data export are not automated; use the Supabase dashboard with appropriate authorization.
- Live authenticated CRUD and the assessment-ownership migration must be verified in the target Supabase project before production use.

## Documentation

- [`docs/PROJECT_ARCHITECTURE.md`](docs/PROJECT_ARCHITECTURE.md)
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md)
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)
