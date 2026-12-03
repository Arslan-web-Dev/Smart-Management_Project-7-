"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/modal";
import { useToast } from "@/components/toast";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { calculateAssessment, type AssessmentResult, type BusinessInput } from "@/lib/calculations";
import { currency, formatDate, percent } from "@/lib/format";

const initial: BusinessInput = {
  businessName: "",
  category: "Grocery / General Store",
  city: "",
  investment: 500000,
  shopDeposit: 80000,
  renovation: 40000,
  equipment: 60000,
  initialStock: 120000,
  registration: 10000,
  rent: 25000,
  salaries: 35000,
  utilities: 8000,
  inventory: 90000,
  marketing: 5000,
  otherExpenses: 5000,
  monthlyRevenue: 220000,
  demand: 70,
  competition: 45,
  risk: 35,
};

const money = (value: number) =>
  new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(Math.round(value));

type NumericKey = Exclude<keyof BusinessInput, "businessName" | "category" | "city">;
type ConfirmState = { id: string; name: string } | null;

const GROUPS: Array<{ title: string; fields: Array<{ label: string; key: NumericKey }> }> = [
  {
    title: "Startup budget (PKR)",
    fields: [
      { label: "Available investment", key: "investment" },
      { label: "Shop deposit / advance", key: "shopDeposit" },
      { label: "Renovation / setup", key: "renovation" },
      { label: "Equipment / furniture", key: "equipment" },
      { label: "Initial stock", key: "initialStock" },
      { label: "Registration / licenses", key: "registration" },
    ],
  },
  {
    title: "Monthly operating budget (PKR)",
    fields: [
      { label: "Shop rent", key: "rent" },
      { label: "Staff salaries", key: "salaries" },
      { label: "Utilities", key: "utilities" },
      { label: "Inventory replenishment", key: "inventory" },
      { label: "Marketing", key: "marketing" },
      { label: "Other expenses", key: "otherExpenses" },
      { label: "Expected monthly revenue", key: "monthlyRevenue" },
    ],
  },
];

type AiMeta = { provider: string; disclaimer: string } | null;

export function FeasibilityWorkspace() {
  const { pushToast } = useToast();
  const [form, setForm] = useState<BusinessInput>(initial);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [history, setHistory] = useState<AssessmentResult[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ai, setAi] = useState<string[]>([]);
  const [aiMeta, setAiMeta] = useState<AiMeta>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ assessments: AssessmentResult[] }>("/api/assessments")
      .then((payload) => {
        if (!cancelled) setHistory(payload.assessments);
      })
      .catch((requestError) => {
        if (!cancelled) pushToast(errorMessage(requestError), "error");
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  function update<K extends keyof BusinessInput>(key: K, value: BusinessInput[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function analyze(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (form.businessName.trim().length < 2) {
      setError("Enter a business name with at least 2 characters.");
      return;
    }
    if (!form.city.trim()) {
      setError("Enter the city or locality.");
      return;
    }

    setSaving(true);
    try {
      const payload = await apiRequest<{ assessment: AssessmentResult }>(
        "/api/assessments",
        { method: "POST", body: JSON.stringify(form) },
      );
      setResult(payload.assessment);
      setHistory((current) => [
        payload.assessment,
        ...current.filter((item) => item.id !== payload.assessment.id),
      ]);
      setAi([]);
      setAiMeta(null);
      setError("");
      pushToast("Assessment saved to your account.", "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (requestError) {
      const message = errorMessage(requestError);
      setError(message);
      pushToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  function openHistory(item: AssessmentResult) {
    setResult(item);
    setForm(item.input);
    setAi([]);
    setAiMeta(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function getAi() {
    if (!result) return;
    setAiBusy(true);
    setError("");
    try {
      const payload = await apiRequest<{
        recommendations: string[];
        provider: string;
        disclaimer: string;
      }>("/api/ai-recommendations", {
        method: "POST",
        body: JSON.stringify({
          ...result.input,
          monthlyExpenses: result.monthlyExpenses,
          monthlyProfit: result.monthlyProfit,
          startupCost: result.startupCost,
          roi: result.roi,
          feasibilityScore: result.feasibilityScore,
          classification: result.classification,
        }),
      });
      setAi(payload.recommendations);
      setAiMeta({ provider: payload.provider, disclaimer: payload.disclaimer });
    } catch (requestError) {
      setAi(result.recommendations);
      setAiMeta({
        provider: "rule-based-fallback",
        disclaimer:
          "The AI service is unavailable right now, so the deterministic recommendations are shown.",
      });
      pushToast(errorMessage(requestError), "error");
    } finally {
      setAiBusy(false);
    }
  }

  async function deleteAssessment() {
    if (!confirm) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/assessments/${confirm.id}`, { method: "DELETE" });
      setHistory((current) => current.filter((item) => item.id !== confirm.id));
      if (result?.id === confirm.id) setResult(null);
      setConfirm(null);
      pushToast("Assessment deleted.", "success");
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setDeleting(false);
    }
  }

  const preview = result ? calculateAssessment(result.input) : null;

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / FEASIBILITY ADVISOR</span>
          <h1>Business feasibility advisor</h1>
          <p>
            Estimate startup costs, monthly profitability and a transparent
            feasibility score before committing capital.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn secondary" onClick={() => window.print()}>
            Print report
          </button>
          <Link href="/assessments" className="btn primary">
            Assessment history
          </Link>
        </div>
      </header>

      <div className="feasibility-layout">
        <form className="panel" onSubmit={analyze}>
          <div className="panel-head">
            <div>
              <h2>Business assessment</h2>
              <p>Enter business details and realistic budget assumptions.</p>
            </div>
          </div>

          {error ? (
            <div className="banner banner-error" role="alert">
              {error}
            </div>
          ) : null}

          <div className="section-title">Business profile</div>
          <div className="fields">
            <label className="field">
              <span>Business name</span>
              <input
                required
                maxLength={100}
                value={form.businessName}
                onChange={(event) => update("businessName", event.target.value)}
                placeholder="e.g. Arslan General Store"
              />
            </label>
            <label className="field">
              <span>Business category</span>
              <select
                value={form.category}
                onChange={(event) => update("category", event.target.value)}
              >
                {[
                  "Grocery / General Store",
                  "Restaurant / Cafe",
                  "Pharmacy / Medical Store",
                  "Clothing / Footwear",
                  "Mobile / Accessories",
                  "Other",
                ].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>City / locality</span>
              <input
                required
                maxLength={80}
                value={form.city}
                onChange={(event) => update("city", event.target.value)}
                placeholder="e.g. Vehari"
              />
            </label>
          </div>

          {GROUPS.map((group) => (
            <section key={group.title}>
              <div className="section-title">{group.title}</div>
              <div className="fields">
                {group.fields.map((field) => (
                  <label className="field" key={field.key}>
                    <span>{field.label}</span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={form[field.key]}
                      onChange={(event) =>
                        update(field.key, Number(event.target.value))
                      }
                    />
                  </label>
                ))}
              </div>
            </section>
          ))}

          <div className="section-title">Market assumptions (0–100)</div>
          <p className="hint">These are your estimates, not live market measurements.</p>
          <div className="fields">
            {(
              [
                { key: "demand", label: "Expected demand" },
                { key: "competition", label: "Competition intensity" },
                { key: "risk", label: "Business risk" },
              ] as const
            ).map((item) => (
              <div className="field" key={item.key}>
                <span>{item.label}</span>
                <div className="range">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={form[item.key]}
                    onChange={(event) => update(item.key, Number(event.target.value))}
                  />
                  <b>{form[item.key]}</b>
                </div>
              </div>
            ))}
          </div>

          <div className="submit-row">
            <button className="btn primary" type="submit" disabled={saving}>
              {saving ? "Saving assessment…" : "Analyze & save assessment"}
            </button>
            <button
              className="btn secondary"
              type="button"
              onClick={() => {
                setForm(initial);
                setResult(null);
                setAi([]);
                setAiMeta(null);
                setError("");
              }}
            >
              Reset form
            </button>
          </div>
        </form>

        <aside>
          {result ? (
            <>
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Feasibility overview</h2>
                    <p>
                      {result.input.businessName} · {result.input.city} ·{" "}
                      {formatDate(result.createdAt)}
                    </p>
                  </div>
                  <Link href={`/assessments/${result.id}`} className="text-link">
                    Open saved →
                  </Link>
                </div>
                <div className="scorebox">
                  <div className="score">{result.feasibilityScore}</div>
                  <div>
                    <strong>{result.classification}</strong>
                    <p>
                      Provisional weighted score out of 100. It is not a
                      probability of business success.
                    </p>
                  </div>
                </div>
                <div className="metrics">
                  <Metric label="Startup cost" value={money(result.startupCost)} sub="One-time setup (PKR)" />
                  <Metric label="Monthly expenses" value={money(result.monthlyExpenses)} sub="Operating cost (PKR)" />
                  <Metric
                    label="Monthly profit"
                    value={money(result.monthlyProfit)}
                    sub="Revenue minus expenses"
                    good={result.monthlyProfit >= 0}
                  />
                  <Metric label="Annual ROI" value={`${result.roi.toFixed(1)}%`} sub="Annual profit / startup cost" />
                  <Metric label="Profit margin" value={percent(result.profitMargin)} sub="Monthly profit / revenue" />
                  <Metric
                    label="Payback period"
                    value={result.paybackMonths ? `${result.paybackMonths.toFixed(1)} mo` : "N/A"}
                    sub="Only when monthly profit is positive"
                  />
                </div>

                <div className="section-title">Score breakdown</div>
                {result.factorScores.map((factor) => (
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
                {preview ? (
                  <p className="panel-note">
                    Recomputed preview: {preview.feasibilityScore}/100. The saved
                    assessment is the server-calculated record.
                  </p>
                ) : null}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Recommendations</h2>
                    <p>Planning guidance based on this assessment.</p>
                  </div>
                </div>
                <ul className="list">
                  {(ai.length ? ai : result.recommendations).map((item, index) => (
                    <li key={`${index}-${item.slice(0, 12)}`}>{item}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => void getAi()}
                  disabled={aiBusy}
                >
                  {aiBusy ? "Generating…" : "Generate AI recommendations"}
                </button>
                <p className="panel-note">
                  {aiMeta
                    ? `Provider: ${aiMeta.provider}. ${aiMeta.disclaimer}`
                    : "AI is optional. Deterministic rule-based guidance is used when Gemini is not configured."}
                </p>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Assumptions &amp; limitations</h2>
                  </div>
                </div>
                <ul className="list">
                  {result.assumptions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Your results will appear here</h2>
                  <p>
                    Complete the form and select Analyze &amp; save assessment to
                    calculate startup cost, monthly profit, ROI and feasibility.
                  </p>
                </div>
              </div>
              <div className="empty-state large">
                No assessment generated yet. Saved assessments appear in your
                private history below.
              </div>
            </section>
          )}

          <section className="panel no-print">
            <div className="panel-head">
              <div>
                <h2>Recent assessments</h2>
                <p>Saved to your SmartManage account.</p>
              </div>
              <Link href="/assessments" className="text-link">
                View all →
              </Link>
            </div>
            {historyLoading ? (
              <div>
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-line short" />
              </div>
            ) : history.length ? (
              <div className="history-list">
                {history.slice(0, 8).map((item) => (
                  <div className="history-row" key={item.id}>
                    <button
                      type="button"
                      className="history-open"
                      onClick={() => openHistory(item)}
                    >
                      <strong>{item.input.businessName}</strong>
                      <small>
                        {item.input.city} · {formatDate(item.createdAt)} ·{" "}
                        {currency(item.startupCost)} startup
                      </small>
                    </button>
                    <span className="badge badge-info">{item.feasibilityScore}/100</span>
                    <div className="table-actions">
                      <Link
                        href={`/assessments/${item.id}`}
                        className="icon-button"
                        aria-label={`Open ${item.input.businessName} details`}
                      >
                        →
                      </Link>
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() =>
                          setConfirm({
                            id: item.id,
                            name: item.input.businessName,
                          })
                        }
                        aria-label={`Delete ${item.input.businessName} assessment`}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">No saved assessments yet.</div>
            )}
          </section>
        </aside>
      </div>

      {confirm ? (
        <ConfirmDialog
          title="Delete assessment?"
          message={`"${confirm.name}" will be permanently removed from your assessment history.`}
          busy={deleting}
          onCancel={() => setConfirm(null)}
          onConfirm={() => void deleteAssessment()}
        />
      ) : null}

      <p className="page-foot">
        Currency: PKR · Educational planning estimate only. Verify rent, demand,
        competitors and costs locally before making financial decisions.
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  good,
}: {
  label: string;
  value: string;
  sub: string;
  good?: boolean;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong style={good === undefined ? undefined : { color: good ? "#21834b" : "#b33b45" }}>
        {value}
      </strong>
      <small>{sub}</small>
    </div>
  );
}
