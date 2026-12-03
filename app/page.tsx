import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "SmartManage | Feasibility & Budget Planning",
  description:
    "Assess business opportunities and manage project budgets, teams, tasks and expenses in one secure workspace.",
};
export const dynamic = "force-dynamic";

export default async function Home() {
  let signedIn = false;
  let displayName = "";
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      signedIn = Boolean(data.user);
      displayName =
        typeof data.user?.user_metadata?.full_name === "string"
          ? data.user.user_metadata.full_name
          : data.user?.email?.split("@")[0] ?? "";
    } catch {
      signedIn = false;
    }
  }

  return (
    <main className="shell" style={{ maxWidth: 1180 }}>
      <header className="topbar">
        <Link href="/" className="brand">
          <div className="mark">SM</div>
          <div>
            <h1>SmartManage</h1>
            <p>INTEGRATED SMB MANAGEMENT PLATFORM</p>
          </div>
        </Link>
        <nav className="landing-actions">
          {signedIn ? (
            <Link className="btn primary" href="/dashboard">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link className="btn secondary" href="/login">
                Sign in
              </Link>
              <Link className="btn primary" href="/register">
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="hero">
        <div className="eyebrow">One secure workspace · Two powerful modules</div>
        <h2>Make better business decisions. Manage every project budget.</h2>
        <p>
          Evaluate a business opportunity with the Feasibility Advisor, then plan
          and control the people, tasks and costs needed to execute it with Budget
          Maker.
          {signedIn && displayName ? ` Welcome back, ${displayName}.` : ""}
        </p>
        <div className="hero-actions">
          <Link className="btn primary light" href={signedIn ? "/dashboard" : "/register"}>
            {signedIn ? "Go to dashboard" : "Start free"}
          </Link>
          <Link className="btn secondary light-outline" href="/feasibility">
            Explore feasibility advisor
          </Link>
        </div>
      </section>

      <section className="landing-cards">
        <article className="card landing-card">
          <div className="landing-icon">◈</div>
          <h3>Feasibility Advisor</h3>
          <p className="hint">
            Assess business ideas, startup capital, operating costs, profitability
            and provisional feasibility. Save every assessment to your private
            account history.
          </p>
          <ul className="landing-list">
            <li>Startup cost and monthly profit estimates</li>
            <li>Annual ROI and payback period</li>
            <li>Explainable weighted feasibility score</li>
            <li>Optional Gemini-assisted recommendations</li>
          </ul>
          <Link className="btn primary" href="/feasibility">
            Open Feasibility Advisor →
          </Link>
        </article>

        <article className="card landing-card">
          <div className="landing-icon">▣</div>
          <h3>Budget Maker</h3>
          <p className="hint">
            Create SMB projects, allocate budgets, plan team resources, assign
            tasks, record expenses and review budget utilization with reports.
          </p>
          <ul className="landing-list">
            <li>Project portfolio with approved budgets</li>
            <li>Team allocation and task tracking</li>
            <li>Expense ledger and remaining budget</li>
            <li>CSV export and print-ready reports</li>
          </ul>
          <Link className="btn primary" href="/budget">
            Open Budget Maker →
          </Link>
        </article>
      </section>

      <section className="card landing-workflow">
        <h3>Integrated workflow</h3>
        <div className="workflow-grid">
          {[
            ["1", "Evaluate", "Assess the opportunity and save the result."],
            ["2", "Approve", "Create a project with a realistic budget."],
            ["3", "Execute", "Assign people and plan the work."],
            ["4", "Track", "Record real expenses and task progress."],
            ["5", "Review", "Use live dashboard totals and reports."],
          ].map(([step, title, copy]) => (
            <div className="workflow-step" key={step}>
              <span>{step}</span>
              <strong>{title}</strong>
              <small>{copy}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-trust">
        <div>
          <strong>Private by design</strong>
          <span>Supabase Auth + Row Level Security</span>
        </div>
        <div>
          <strong>Real database records</strong>
          <span>No browser-only production data</span>
        </div>
        <div>
          <strong>Transparent estimates</strong>
          <span>Assumptions and limitations disclosed</span>
        </div>
      </section>

      <footer className="foot">
        SmartManage · Educational SMB project management platform · Financial
        values are entered in PKR. The feasibility score is a provisional
        indicator, not a probability of success or a validated ML prediction.
      </footer>
    </main>
  );
}
