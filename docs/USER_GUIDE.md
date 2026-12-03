# User guide

## 1. Create an account

1. Open the app and select **Create account**.
2. Enter your full name, email address and a password of at least 8 characters. Confirm the password.
3. Submit the form.
4. If email confirmation is enabled in Supabase, open the confirmation email and follow the link. Then sign in.
5. If confirmation is disabled for your environment, you are signed in immediately and taken to the dashboard.

Use the **Sign in** page for an existing account. The **Forgot password?** link sends a reset email. Open the email link, choose a new password, then sign in with the new password.

## 2. Navigate the workspace

After signing in, the sidebar provides:

- **Dashboard** — live totals and recent activity
- **Feasibility Advisor** — assess a business idea and review saved assessments
- **Budget Maker** — manage projects, team members, tasks and expenses
- **Assessments** — browse and delete saved feasibility assessments
- **Settings** — update your profile and password
- **Sign out** — end the session

On small screens, use the menu button to open or close the navigation.

The dashboard loads data for your account only. Use **Refresh** to reload the latest totals. If loading fails, an error panel and **Try again** button appear.

## 3. Assess a business idea

1. Open **Feasibility Advisor**.
2. Enter the business name, category and city/locality.
3. Enter the available investment and one-time startup costs:
   - shop deposit or advance
   - renovation and setup
   - equipment and furniture
   - initial stock
   - registration and licences
4. Enter monthly operating assumptions:
   - rent
   - staff salaries
   - utilities
   - inventory replenishment
   - marketing
   - other expenses
   - expected monthly revenue
5. Set demand, competition and risk assumptions from 0 to 100.
6. Select **Analyze and save assessment**.

The result shows startup cost, monthly operating cost, profit, annual profit, profit margin, annual ROI and payback period. It also shows the weighted feasibility score, factor breakdown, recommendations and assumptions.

Every assessment is saved to your account. Use **Recent assessments** or the **Assessments** page to reopen a saved result. Use **Delete** to remove an assessment you own.

### Optional AI recommendations

Select **Get AI recommendations** after an assessment exists. When the server has a Gemini key, this adds AI-assisted suggestions. Without a key, during a rate limit or if the AI response fails, the app falls back to deterministic rule-based recommendations. The financial result and score do not depend on the AI service.

### Print or save a report

Use **Print report** to open the browser print dialog. Choose a printer or save as PDF.

## 4. Manage project budgets

Open **Budget Maker**. The workspace has six tabs.

### Overview
Shows the selected project's approved budget, actual expenses, remaining budget, utilisation, team monthly run-rate, task estimate, forecast and progress. Use the project selector to switch projects.

### Projects
1. Select **+ New project**.
2. Enter a name, client or business name, status, approved budget and optional start/end dates.
3. Save. The project becomes available to all other tabs.
4. Use **Edit** or **Delete** on a project row. Deleting a project also removes its team members, tasks and expenses.

Project statuses are Planning, Active, On hold and Completed.

### Team
1. Select a project, open **Team**, then select **+ Add member**.
2. Enter the member's name, role, monthly rate and allocation percentage (1–100).
3. Save. Edit or delete members from the table.

Team monthly run-rate is a planning cost. It is reported separately from actual expenses.

### Tasks
1. Open **Tasks** for the selected project and select **+ Add task**.
2. Enter a title, optional description, assignee, status, estimated hours, hourly rate and optional due date.
3. Save. Edit, change status or delete tasks from the table.

Task statuses are To do, In progress, Done and Blocked. A task may be unassigned. Deleting a team member leaves existing tasks in place with no assignee.

### Expenses
1. Open **Expenses** and select **+ Add expense**.
2. Enter a title, category, amount, date, recurring flag and optional notes.
3. Save. Edit or delete expenses from the table.

Expenses are actual ledger entries and reduce the remaining project budget.

### Reports
The Reports tab summarises the selected project, shows category totals and provides:

- **Print report** — print or save the report as PDF
- **Export CSV** — download the project's expense ledger as a CSV file

All financial values are entered and displayed in PKR.

## 5. Review the dashboard

The dashboard combines your own project and assessment records:

- total projects and saved assessments
- allocated budget
- actual expenses
- remaining budget
- team members and monthly run-rate
- task progress and task estimate
- recent projects and recent activity
- project status breakdown

If there are no records, the dashboard shows zero totals and an empty state with links to create a project or assessment.

## 6. Update account settings

Open **Settings**.

- **Profile** — change the display name shown in navigation.
- **Account** — read-only email, creation date, last sign-in and email-confirmation status.
- **Password** — enter your current password, then a new password of at least 8 characters and confirm it. You need the current password to make the change.
- **Data & privacy** — explains how records are isolated by user and RLS.

Account deletion and full data export are not automated. Use the Supabase dashboard with appropriate authorization if you need to remove an account or export data.

## 7. Privacy and ownership

Your projects, team members, tasks, expenses and assessments belong to your authenticated user account. The application derives your identity from the server-side session and database RLS blocks access to other users' records.

Do not share your password or session. Sign out when using a shared device.

## 8. Troubleshooting

- **Configuration notice** — add the Supabase URL and publishable key to `.env.local`, then restart the development server.
- **Login fails** — check the email and password. If email confirmation is enabled, confirm your address first.
- **Reset link expired** — request a new password reset email.
- **Redirect loop** — verify the Supabase site URL and redirect allow-list include your app origin and `/auth/callback`.
- **Assessment history is empty** — confirm the assessment-ownership migration has been applied and that you are signed in to the account that created the assessments.
- **Project data is empty** — confirm the Budget Maker migration has been applied and you are signed in to the correct account.
- **API returns 401** — the session has expired or cookies are blocked. Sign in again.
- **AI recommendations are unavailable** — the app is using the rule-based fallback, or the AI endpoint has hit a rate limit.

All entered values are planning assumptions. Confirm costs, legal requirements and local market conditions independently.
