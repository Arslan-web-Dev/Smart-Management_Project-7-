# Testing report

This document records the checks performed in this workspace and separates verified results from checks that require a live Supabase project or credentials.

## Environment

- Platform: Windows (PowerShell)
- Node.js 22+ / npm
- Next.js App Router with the Supabase SSR client
- Tests use the built-in Node test runner with TypeScript type stripping

## Automated test coverage

`npm test` runs four test files:

| File | Coverage |
| --- | --- |
| `tests/budget.test.mjs` | Budget summaries, run-rate versus actual expenses, task estimates, progress, utilisation, portfolio totals, invalid-number handling |
| `tests/calculations.test.mjs` | Startup and monthly totals, bounded feasibility score, payback handling for a loss-making business |
| `tests/validation.test.mjs` | Project, team-member, task, expense, assessment and AI request validation, including invalid UUIDs, dates, money, percentages and oversized payloads |
| `tests/dashboard.test.mjs` | Dashboard totals from records, recent-activity ordering, status breakdown, empty-state aggregation |

Total: 20 tests.

## Verification commands and results

The following commands were run after the application code and documentation were updated:

```bash
npm install
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Recorded results:

- `npm install` — completed. The production dependency audit reported 0 vulnerabilities after upgrading Next.js to 16.5.0.
- `npm run lint` — passed with no errors.
- `npx tsc --noEmit` — passed with no errors.
- `npm test` — 20 tests passed, 0 failed.
- `npm run build` — production build completed successfully.

The project also defines `npm run typecheck`, which runs `next typegen` before `tsc --noEmit`. This keeps type checking reliable on a fresh checkout where generated Next.js route types do not exist yet. The CI workflow runs lint, typecheck, tests and build.

## Production smoke checks

A production build was started with `npm start` on port 3100 and checked with HTTP requests:

| Request | Result |
| --- | --- |
| `GET /` | `200` |
| `GET /login` | `200` |
| `GET /dashboard` (anonymous) | `307` redirect to `/login?next=%2Fdashboard` |
| `GET /api/health` | `200` with status/configuration JSON |
| `GET /api/projects` (anonymous) | `401` with `{"error":"Authentication required."}` |

These checks verify the public pages, protected-route redirect and anonymous API rejection. They do not prove authenticated CRUD behaviour.

## Security checks performed

- `.env.local` is not tracked by Git.
- No publishable key, anon JWT, service-role key, database password or Gemini key was found in the tracked source diff.
- `.env.example` contains placeholders only.
- RLS is enabled in both the fresh schema and the additive migration.
- Authenticated API routes derive the user ID from `supabase.auth.getUser()` and filter by `owner_id`.
- Parent-project ownership is checked before creating team members, tasks and expenses.
- Unknown database errors are logged server-side and returned as generic client messages.
- The AI endpoint requires authentication, validates and bounds input, rate-limits requests and falls back safely.

## Not verified in this environment

The following checks require a live authenticated Supabase session, a test user, the applied ownership migration or the database password/service-role key. They were **not** executed here and must not be reported as passing until they are run:

1. Applying `supabase/migrations/20261203000000_assessment_ownership.sql` to the target database.
2. Registering and confirming a real user end to end.
3. Signing in, refreshing a session and signing out in a live browser.
4. Creating, editing, reading and deleting projects, team members, tasks and expenses with a real session.
5. Saving, reading and deleting feasibility assessments.
6. Verifying that a second user cannot read or modify the first user's records.
7. Sending a real password-reset and confirmation email.
8. Calling the AI endpoint with a configured Gemini key and verifying the live provider response.
9. Testing rate-limit behaviour across multiple server instances.

The supplied public Supabase URL/publishable key are not sufficient for schema changes or authenticated test-user creation. The application code and SQL migration are ready, but the live database migration and authenticated CRUD checks remain pending operator access.

## Manual test plan for the live environment

Run these checks against the target Supabase project after applying both migrations.

### Authentication
- Register a new user with email confirmation enabled, confirm the email, then sign in.
- Sign out and confirm protected pages redirect to login.
- Request a password reset, open the email link, set a new password and sign in.
- Update the display name and password in Settings.
- Confirm an invalid password shows a friendly error without leaking internal details.

### Budget CRUD
- Create a project, edit it, change its status and delete it.
- Add, edit and delete a team member.
- Add a task, assign it to a team member, change its status, unassign it and delete it.
- Add an expense, edit the amount and delete it.
- Confirm deleting a project removes its child records.
- Confirm the dashboard totals change after each operation.

### Assessment persistence
- Run an assessment and confirm it appears in history.
- Open its detail page and verify saved inputs, score factors and recommendations.
- Delete it and confirm it disappears from history and the dashboard.
- Sign in as a second user and confirm none of the first user's assessments are visible.

### RLS probes
- With user A signed in, try to update or delete a record by user B's ID through the UI or an API client.
- Confirm the API returns `404` or the database returns no rows.
- Confirm anonymous API calls return `401`.

### AI
- Without `GEMINI_API_KEY`, confirm the endpoint returns rule-based recommendations.
- With a key and quota available, confirm the response provider is `gemini`.
- Simulate a provider error or timeout and confirm the fallback response is returned.

## Known limitations of this test run

- Unit tests exercise pure TypeScript modules; they do not mock Supabase or the Next.js request lifecycle.
- No browser end-to-end test framework is installed.
- The production smoke check used one server instance and anonymous requests only.
- The live database migration and authenticated CRUD verification are pending credentials/operator access, as described above.
