import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteAssessmentButton } from "@/components/assessments/delete-assessment-button";
import { createClient } from "@/lib/supabase/server";
import {
  ASSESSMENT_COLUMNS,
  mapAssessment,
  type AssessmentRow,
} from "@/lib/data";
import { currency, formatDate, formatDateTime, percent } from "@/lib/format";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return { title: `Assessment ${id.slice(0, 8)} | SmartManage` };
}

export default async function AssessmentDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;

  const { data, error } = userId
    ? await supabase
        .from("assessments")
        .select(ASSESSMENT_COLUMNS)
        .eq("id", id)
        .eq("owner_id", userId)
        .maybeSingle()
    : { data: null, error: null };

  if (error || !data) notFound();

  const assessment = mapAssessment(data as AssessmentRow);
  const input = assessment.input;

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / ASSESSMENT DETAIL</span>
          <h1>{input.businessName}</h1>
          <p>
            {input.category} · {input.city} · Saved{" "}
            {formatDateTime(assessment.createdAt)}
          </p>
        </div>
        <div className="page-actions">
          <Link href="/assessments" className="btn secondary">
            ← Back to history
          </Link>
          <DeleteAssessmentButton
            id={assessment.id}
            name={input.businessName}
            redirectTo="/assessments"
            label="Delete"
          />
        </div>
      </header>

      <div className="dashboard-two-col">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Feasibility result</h2>
              <p>Server-calculated weighted indicator</p>
            </div>
            <span className="badge badge-info">{assessment.classification}</span>
          </div>
          <div className="scorebox">
            <div className="score">{assessment.feasibilityScore}</div>
            <div>
              <strong>{assessment.classification}</strong>
              <p>
                Provisional score out of 100. This is not a probability of
                business success or a validated ML prediction.
              </p>
            </div>
          </div>
          <div className="metrics">
            <div className="metric">
              <span>Startup cost</span>
              <strong>{currency(assessment.startupCost)}</strong>
              <small>One-time setup</small>
            </div>
            <div className="metric">
              <span>Monthly expenses</span>
              <strong>{currency(assessment.monthlyExpenses)}</strong>
              <small>Operating cost</small>
            </div>
            <div className="metric">
              <span>Monthly profit</span>
              <strong className={assessment.monthlyProfit < 0 ? "text-danger" : undefined}>
                {currency(assessment.monthlyProfit)}
              </strong>
              <small>Revenue minus expenses</small>
            </div>
            <div className="metric">
              <span>Annual ROI</span>
              <strong>{percent(assessment.roi)}</strong>
              <small>Annual profit / startup cost</small>
            </div>
            <div className="metric">
              <span>Profit margin</span>
              <strong>{percent(assessment.profitMargin)}</strong>
              <small>Monthly profit / revenue</small>
            </div>
            <div className="metric">
              <span>Payback period</span>
              <strong>
                {assessment.paybackMonths
                  ? `${assessment.paybackMonths.toFixed(1)} months`
                  : "N/A"}
              </strong>
              <small>Shown only for positive monthly profit</small>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Score breakdown</h2>
              <p>Weighted factors used in the score</p>
            </div>
          </div>
          {assessment.factorScores.map((factor) => (
            <div className="factor" key={factor.name}>
              <div className="factor-head">
                <span>
                  {factor.name} · {factor.weight}%
                </span>
                <b>{factor.score.toFixed(0)}/100</b>
              </div>
              <div className="bar">
                <i style={{ width: `${factor.score}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className="dashboard-two-col">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Recommendations</h2>
              <p>Deterministic guidance saved with this assessment</p>
            </div>
          </div>
          <ul className="list">
            {assessment.recommendations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Assumptions &amp; limitations</h2>
            </div>
          </div>
          <ul className="list">
            {assessment.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Inputs recorded</h2>
            <p>Your original planning assumptions</p>
          </div>
        </div>
        <div className="input-grid">
          <div>
            <small>Available investment</small>
            <strong>{currency(input.investment)}</strong>
          </div>
          <div>
            <small>Shop deposit</small>
            <strong>{currency(input.shopDeposit)}</strong>
          </div>
          <div>
            <small>Renovation / setup</small>
            <strong>{currency(input.renovation)}</strong>
          </div>
          <div>
            <small>Equipment</small>
            <strong>{currency(input.equipment)}</strong>
          </div>
          <div>
            <small>Initial stock</small>
            <strong>{currency(input.initialStock)}</strong>
          </div>
          <div>
            <small>Registration</small>
            <strong>{currency(input.registration)}</strong>
          </div>
          <div>
            <small>Monthly rent</small>
            <strong>{currency(input.rent)}</strong>
          </div>
          <div>
            <small>Monthly salaries</small>
            <strong>{currency(input.salaries)}</strong>
          </div>
          <div>
            <small>Utilities</small>
            <strong>{currency(input.utilities)}</strong>
          </div>
          <div>
            <small>Inventory replenishment</small>
            <strong>{currency(input.inventory)}</strong>
          </div>
          <div>
            <small>Marketing</small>
            <strong>{currency(input.marketing)}</strong>
          </div>
          <div>
            <small>Other expenses</small>
            <strong>{currency(input.otherExpenses)}</strong>
          </div>
          <div>
            <small>Expected monthly revenue</small>
            <strong>{currency(input.monthlyRevenue)}</strong>
          </div>
          <div>
            <small>Demand assumption</small>
            <strong>{input.demand}/100</strong>
          </div>
          <div>
            <small>Competition assumption</small>
            <strong>{input.competition}/100</strong>
          </div>
          <div>
            <small>Risk assumption</small>
            <strong>{input.risk}/100</strong>
          </div>
        </div>
        <p className="panel-note">
          Saved {formatDate(assessment.createdAt)}. Open the Feasibility Advisor
          to run a new assessment with updated assumptions.
        </p>
      </section>

      <p className="page-foot">
        Educational planning estimate only. Confirm costs, legal requirements and
        local market conditions independently.
      </p>
    </div>
  );
}
