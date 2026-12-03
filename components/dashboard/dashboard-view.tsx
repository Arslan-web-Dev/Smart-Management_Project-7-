"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import type { DashboardData } from "@/lib/dashboard";
import { currency, formatDate, percent } from "@/lib/format";
import { PROJECT_STATUS_LABELS } from "@/lib/budget";
import type { ProjectStatus } from "@/lib/budget";
import { useToast } from "@/components/toast";

function StatCard({
  label,
  value,
  detail,
  tone = "default",
}: {
  label: string;
  value: string;
  detail: string;
  tone?: "default" | "positive" | "warning";
}) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="dashboard-grid" aria-busy="true" aria-label="Loading dashboard">
      <div className="stat-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="stat-card" key={item}>
            <div className="skeleton skeleton-line short" />
            <div className="skeleton skeleton-value" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-block" />
      </div>
      <div className="panel">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-block" />
      </div>
    </div>
  );
}

export function DashboardView({ displayName }: { displayName: string }) {
  const { pushToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiRequest<{ dashboard: DashboardData }>(
        "/api/dashboard",
      );
      setData(payload.dashboard);
    } catch (requestError) {
      const message = errorMessage(requestError);
      setError(message);
      pushToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ dashboard: DashboardData }>("/api/dashboard")
      .then((payload) => {
        if (!cancelled) setData(payload.dashboard);
      })
      .catch((requestError) => {
        if (cancelled) return;
        const message = errorMessage(requestError);
        setError(message);
        pushToast(message, "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  const greeting = displayName ? `, ${displayName.split(" ")[0]}` : "";

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / DASHBOARD</span>
          <h1>Welcome back{greeting}</h1>
          <p>Live totals from your own projects, teams, tasks and assessments.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn secondary" onClick={() => void load()}>
            Refresh
          </button>
          <Link href="/budget" className="btn primary">
            + New project
          </Link>
        </div>
      </header>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <section className="panel error-panel">
          <h2>Dashboard could not load</h2>
          <p>{error}</p>
          <button type="button" className="btn primary" onClick={() => void load()}>
            Try again
          </button>
        </section>
      ) : null}

      {!loading && !error && data ? (
        <div className="dashboard-grid">
          <section className="stat-grid" aria-label="Summary statistics">
            <StatCard
              label="Total projects"
              value={String(data.totals.projects)}
              detail={`${data.totals.assessments} saved assessments`}
            />
            <StatCard
              label="Allocated budget"
              value={currency(data.totals.allocatedBudget)}
              detail="Approved across all projects"
            />
            <StatCard
              label="Total expenses"
              value={currency(data.totals.totalExpenses)}
              detail={`${percent(data.totals.utilization)} utilized`}
              tone={data.totals.utilization > 100 ? "warning" : "default"}
            />
            <StatCard
              label="Remaining budget"
              value={currency(data.totals.remainingBudget)}
              detail={
                data.totals.remainingBudget < 0 ? "Over budget" : "Available balance"
              }
              tone={data.totals.remainingBudget < 0 ? "warning" : "positive"}
            />
            <StatCard
              label="Team members"
              value={String(data.totals.teamMembers)}
              detail="Across all active projects"
            />
            <StatCard
              label="Pending tasks"
              value={String(data.totals.pendingTasks)}
              detail={`${data.totals.completedTasks} completed`}
              tone="warning"
            />
            <StatCard
              label="Completed tasks"
              value={String(data.totals.completedTasks)}
              detail={`of ${data.totals.totalTasks} total tasks`}
              tone="positive"
            />
            <StatCard
              label="Team run-rate"
              value={currency(data.totals.teamMonthlyCost)}
              detail="Estimated monthly cost"
            />
          </section>

          <div className="dashboard-two-col">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Financial overview</h2>
                  <p>Recorded expenses compared with approved budget</p>
                </div>
                <span className="badge badge-info">{percent(data.totals.utilization)}</span>
              </div>
              <div className="progress-track large">
                <span
                  style={{
                    width: `${Math.min(100, Math.max(0, data.totals.utilization))}%`,
                  }}
                />
              </div>
              <div className="financial-row">
                <div>
                  <small>Budget</small>
                  <strong>{currency(data.totals.allocatedBudget)}</strong>
                </div>
                <div>
                  <small>Spent</small>
                  <strong>{currency(data.totals.totalExpenses)}</strong>
                </div>
                <div>
                  <small>Remaining</small>
                  <strong>{currency(data.totals.remainingBudget)}</strong>
                </div>
              </div>
              <p className="panel-note">
                Team run-rate and task effort are planning estimates and are not
                added to recorded cash expenses.
              </p>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Project status</h2>
                  <p>Portfolio distribution</p>
                </div>
              </div>
              <div className="status-breakdown">
                {data.statusBreakdown.map((item) => (
                  <div key={item.status} className="status-row">
                    <span
                      className={`status-dot status-${item.status}`}
                      aria-hidden="true"
                    />
                    <span>{PROJECT_STATUS_LABELS[item.status as ProjectStatus] ?? item.status}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Project progress</h2>
                <p>Task completion for your most recently updated projects</p>
              </div>
              <Link href="/budget" className="text-link">
                Open Budget Maker →
              </Link>
            </div>
            {data.projectProgress.length ? (
              <div className="progress-list">
                {data.projectProgress.map((project) => (
                  <div className="progress-item" key={project.id}>
                    <div className="progress-item-head">
                      <strong>{project.name}</strong>
                      <span>{percent(project.progress)}</span>
                    </div>
                    <div className="progress-track">
                      <span style={{ width: `${Math.min(100, project.progress)}%` }} />
                    </div>
                    <small>
                      {currency(project.spent)} spent of {currency(project.allocated)}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No projects yet. Create a project to start tracking progress.</p>
                <Link href="/budget" className="btn primary">
                  Create your first project
                </Link>
              </div>
            )}
          </section>

          <div className="dashboard-two-col">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Recent projects</h2>
                  <p>Latest budget activity</p>
                </div>
              </div>
              {data.recentProjects.length ? (
                <div className="compact-list">
                  {data.recentProjects.map((project) => (
                    <div className="compact-row" key={project.id}>
                      <div>
                        <strong>{project.name}</strong>
                        <small>
                          {currency(project.spent)} of {currency(project.approvedBudget)}
                        </small>
                      </div>
                      <span className="badge badge-info">
                        {project.status.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">No projects yet.</div>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Recent activities</h2>
                  <p>Expenses, tasks and assessments</p>
                </div>
              </div>
              {data.recentActivities.length ? (
                <div className="activity-list">
                  {data.recentActivities.map((activity) => (
                    <div className="activity-row" key={activity.id}>
                      <span className={`activity-dot activity-${activity.status}`} />
                      <div>
                        <strong>{activity.title}</strong>
                        <small>
                          {activity.detail} · {formatDate(activity.date)}
                        </small>
                      </div>
                      {activity.amount !== null ? (
                        <span className="activity-amount">{currency(activity.amount)}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">No activity recorded yet.</div>
              )}
            </section>
          </div>

          <section className="quick-actions">
            <Link href="/budget" className="quick-action">
              <span>▣</span>
              <strong>Plan a budget</strong>
              <small>Add a project, team and tasks</small>
            </Link>
            <Link href="/budget" className="quick-action">
              <span>↗</span>
              <strong>Record an expense</strong>
              <small>Update actual spending</small>
            </Link>
            <Link href="/feasibility" className="quick-action">
              <span>◈</span>
              <strong>Run a feasibility check</strong>
              <small>Evaluate a new business idea</small>
            </Link>
            <Link href="/assessments" className="quick-action">
              <span>▤</span>
              <strong>Review assessments</strong>
              <small>Open saved assessment history</small>
            </Link>
          </section>
        </div>
      ) : null}
    </div>
  );
}
