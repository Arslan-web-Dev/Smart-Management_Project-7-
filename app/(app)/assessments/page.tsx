import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAssessmentButton } from "@/components/assessments/delete-assessment-button";
import { createClient } from "@/lib/supabase/server";
import {
  ASSESSMENT_COLUMNS,
  mapAssessment,
  type AssessmentRow,
} from "@/lib/data";
import { currency, formatDate, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Assessments | SmartManage" };
export const dynamic = "force-dynamic";

export default async function AssessmentsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;

  const { data, error } = userId
    ? await supabase
        .from("assessments")
        .select(ASSESSMENT_COLUMNS)
        .eq("owner_id", userId)
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [], error: null };

  const assessments = (data ?? []).map((row: unknown) =>
    mapAssessment(row as AssessmentRow),
  );
  const averageScore = assessments.length
    ? Math.round(
        assessments.reduce((sum, item) => sum + item.feasibilityScore, 0) /
          assessments.length,
      )
    : 0;
  const totalStartup = assessments.reduce(
    (sum, item) => sum + item.startupCost,
    0,
  );

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / ASSESSMENTS</span>
          <h1>Assessment history</h1>
          <p>
            Private feasibility assessments saved to your account. Open any
            record to review its full detail.
          </p>
        </div>
        <div className="page-actions">
          <Link href="/feasibility" className="btn primary">
            + New assessment
          </Link>
        </div>
      </header>

      {error ? (
        <section className="panel error-panel">
          <h2>Assessments could not load</h2>
          <p>
            The assessment table is unavailable. Confirm the ownership migration
            has been applied to Supabase, then refresh this page.
          </p>
        </section>
      ) : null}

      {!error ? (
        <section className="stat-grid">
          <article className="stat-card">
            <span>Saved assessments</span>
            <strong>{assessments.length}</strong>
            <small>Private to your account</small>
          </article>
          <article className="stat-card">
            <span>Average score</span>
            <strong>{averageScore}/100</strong>
            <small>Across saved assessments</small>
          </article>
          <article className="stat-card">
            <span>Total planned startup</span>
            <strong>{currency(totalStartup)}</strong>
            <small>Sum of one-time estimates</small>
          </article>
          <article className="stat-card">
            <span>Latest result</span>
            <strong>
              {assessments[0] ? `${assessments[0].feasibilityScore}/100` : "—"}
            </strong>
            <small>{assessments[0]?.classification ?? "No assessments yet"}</small>
          </article>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Saved assessments</h2>
            <p>Newest first</p>
          </div>
        </div>

        {!error && assessments.length === 0 ? (
          <div className="empty-state large">
            <p>
              No assessments saved yet. Run your first feasibility assessment to
              build a private history.
            </p>
            <Link href="/feasibility" className="btn primary">
              Open Feasibility Advisor
            </Link>
          </div>
        ) : null}

        {!error && assessments.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Category</th>
                  <th>Score</th>
                  <th>Startup cost</th>
                  <th>Monthly profit</th>
                  <th>ROI</th>
                  <th>Saved</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {assessments.map((assessment) => (
                  <tr key={assessment.id}>
                    <td>
                      <Link
                        href={`/assessments/${assessment.id}`}
                        className="table-title-button"
                      >
                        {assessment.input.businessName}
                      </Link>
                      <small className="table-sub">{assessment.input.city}</small>
                    </td>
                    <td>{assessment.input.category}</td>
                    <td>
                      <span className="badge badge-info">
                        {assessment.feasibilityScore}/100
                      </span>
                      <small className="table-sub">{assessment.classification}</small>
                    </td>
                    <td>{currency(assessment.startupCost)}</td>
                    <td
                      className={
                        assessment.monthlyProfit < 0 ? "text-danger" : undefined
                      }
                    >
                      {currency(assessment.monthlyProfit)}
                    </td>
                    <td>{percent(assessment.roi)}</td>
                    <td>{formatDate(assessment.createdAt)}</td>
                    <td>
                      <div className="table-actions">
                        <Link
                          href={`/assessments/${assessment.id}`}
                          className="icon-button"
                          aria-label={`Open ${assessment.input.businessName}`}
                        >
                          →
                        </Link>
                        <DeleteAssessmentButton
                          id={assessment.id}
                          name={assessment.input.businessName}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <p className="page-foot">
        Feasibility scores are provisional weighted indicators, not probabilities
        of success. Market assumptions are user-entered.
      </p>
    </div>
  );
}
