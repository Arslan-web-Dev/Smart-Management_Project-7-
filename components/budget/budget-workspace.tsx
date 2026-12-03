"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDialog, Modal } from "@/components/modal";
import { useToast } from "@/components/toast";
import { apiRequest, errorMessage } from "@/lib/client-api";
import {
  EXPENSE_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  currency,
  portfolioTotals,
  summarizeBudget,
  type BudgetExpense,
  type BudgetProject,
  type BudgetTask,
  type ProjectStatus,
  type TaskStatus,
  type TeamMember,
} from "@/lib/budget";
import { formatDate, percent } from "@/lib/format";

type Tab = "overview" | "projects" | "team" | "tasks" | "expenses" | "reports";
type Editor = { id: string | null } | null;

type ProjectForm = {
  name: string;
  clientName: string;
  status: ProjectStatus;
  approvedBudget: string;
  startDate: string;
  endDate: string;
};
type MemberForm = {
  fullName: string;
  roleTitle: string;
  monthlyRate: string;
  allocationPercent: string;
};
type TaskForm = {
  title: string;
  description: string;
  assigneeId: string;
  status: TaskStatus;
  estimatedHours: string;
  hourlyRate: string;
  dueDate: string;
};
type ExpenseForm = {
  title: string;
  category: string;
  amount: string;
  expenseDate: string;
  isRecurring: boolean;
  notes: string;
};
type ConfirmState = {
  title: string;
  message: string;
  action: () => Promise<void>;
};

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "projects", label: "Projects", icon: "▣" },
  { id: "team", label: "Team", icon: "♙" },
  { id: "tasks", label: "Tasks", icon: "☷" },
  { id: "expenses", label: "Expenses", icon: "↗" },
  { id: "reports", label: "Reports", icon: "▤" },
];

const today = () => new Date().toISOString().slice(0, 10);

const emptyProjectForm = (): ProjectForm => ({
  name: "",
  clientName: "",
  status: "planning",
  approvedBudget: "",
  startDate: today(),
  endDate: "",
});
const emptyMemberForm = (): MemberForm => ({
  fullName: "",
  roleTitle: "Team member",
  monthlyRate: "",
  allocationPercent: "100",
});
const emptyTaskForm = (): TaskForm => ({
  title: "",
  description: "",
  assigneeId: "",
  status: "todo",
  estimatedHours: "0",
  hourlyRate: "0",
  dueDate: "",
});
const emptyExpenseForm = (): ExpenseForm => ({
  title: "",
  category: "Operations",
  amount: "",
  expenseDate: today(),
  isRecurring: false,
  notes: "",
});

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`badge status-badge-${status}`}>{PROJECT_STATUS_LABELS[status]}</span>;
}

export function BudgetWorkspace() {
  const { pushToast } = useToast();
  const [projects, setProjects] = useState<BudgetProject[]>([]);
  const [activeId, setActiveId] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const [projectEditor, setProjectEditor] = useState<Editor>(null);
  const [memberEditor, setMemberEditor] = useState<Editor>(null);
  const [taskEditor, setTaskEditor] = useState<Editor>(null);
  const [expenseEditor, setExpenseEditor] = useState<Editor>(null);

  const [projectForm, setProjectForm] = useState<ProjectForm>(emptyProjectForm);
  const [memberForm, setMemberForm] = useState<MemberForm>(emptyMemberForm);
  const [taskForm, setTaskForm] = useState<TaskForm>(emptyTaskForm);
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(emptyExpenseForm);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const payload = await apiRequest<{ projects: BudgetProject[] }>("/api/projects");
      setProjects(payload.projects);
      setActiveId((current) =>
        payload.projects.some((project) => project.id === current)
          ? current
          : payload.projects[0]?.id ?? "",
      );
    } catch (requestError) {
      const message = errorMessage(requestError);
      setLoadError(message);
      pushToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ projects: BudgetProject[] }>("/api/projects")
      .then((payload) => {
        if (cancelled) return;
        setProjects(payload.projects);
        setActiveId((current) =>
          payload.projects.some((project) => project.id === current)
            ? current
            : payload.projects[0]?.id ?? "",
        );
      })
      .catch((requestError) => {
        if (cancelled) return;
        const message = errorMessage(requestError);
        setLoadError(message);
        pushToast(message, "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  const active = useMemo(
    () => projects.find((project) => project.id === activeId) ?? projects[0] ?? null,
    [projects, activeId],
  );
  const summary = useMemo(() => (active ? summarizeBudget(active) : null), [active]);
  const totals = useMemo(() => portfolioTotals(projects), [projects]);

  function replaceProject(project: BudgetProject) {
    setProjects((current) =>
      current.map((item) => (item.id === project.id ? project : item)),
    );
  }

  function updateActive(mutate: (project: BudgetProject) => BudgetProject) {
    if (!active) return;
    replaceProject(mutate(active));
  }

  function openCreateProject() {
    setProjectForm(emptyProjectForm());
    setProjectEditor({ id: null });
  }

  function openEditProject(project: BudgetProject) {
    setProjectForm({
      name: project.name,
      clientName: project.clientName,
      status: project.status,
      approvedBudget: String(project.approvedBudget),
      startDate: project.startDate ?? "",
      endDate: project.endDate ?? "",
    });
    setProjectEditor({ id: project.id });
  }

  async function saveProject() {
    const name = projectForm.name.trim();
    const budget = Number(projectForm.approvedBudget);
    if (name.length < 2) {
      pushToast("Project name must be at least 2 characters.", "error");
      return;
    }
    if (!Number.isFinite(budget) || budget < 0) {
      pushToast("Enter a valid non-negative approved budget.", "error");
      return;
    }
    if (projectForm.startDate && projectForm.endDate && projectForm.endDate < projectForm.startDate) {
      pushToast("End date cannot be before the start date.", "error");
      return;
    }

    const payload = {
      name,
      clientName: projectForm.clientName.trim(),
      status: projectForm.status,
      approvedBudget: Math.round(budget),
      startDate: projectForm.startDate || null,
      endDate: projectForm.endDate || null,
    };

    setSaving(true);
    try {
      if (projectEditor?.id) {
        const result = await apiRequest<{ project: BudgetProject }>(
          `/api/projects/${projectEditor.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
        replaceProject(result.project);
        pushToast("Project updated.", "success");
      } else {
        const result = await apiRequest<{ project: BudgetProject }>("/api/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setProjects((current) => [result.project, ...current]);
        setActiveId(result.project.id);
        setTab("overview");
        pushToast("Project created.", "success");
      }
      setProjectEditor(null);
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteProject(project: BudgetProject) {
    setConfirm({
      title: "Delete project?",
      message: `"${project.name}" and all of its team members, tasks and expenses will be permanently deleted.`,
      action: async () => {
        setSaving(true);
        try {
          await apiRequest(`/api/projects/${project.id}`, { method: "DELETE" });
          const remaining = projects.filter((item) => item.id !== project.id);
          setProjects(remaining);
          setActiveId(remaining[0]?.id ?? "");
          setConfirm(null);
          pushToast("Project deleted.", "success");
        } catch (requestError) {
          pushToast(errorMessage(requestError), "error");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function openCreateMember() {
    setMemberForm(emptyMemberForm());
    setMemberEditor({ id: null });
  }

  function openEditMember(member: TeamMember) {
    setMemberForm({
      fullName: member.fullName,
      roleTitle: member.roleTitle,
      monthlyRate: String(member.monthlyRate),
      allocationPercent: String(member.allocationPercent),
    });
    setMemberEditor({ id: member.id });
  }

  async function saveMember() {
    if (!active) return;
    const fullName = memberForm.fullName.trim();
    const monthlyRate = Number(memberForm.monthlyRate);
    const allocationPercent = Number(memberForm.allocationPercent);
    if (fullName.length < 2) {
      pushToast("Enter the team member's full name.", "error");
      return;
    }
    if (!Number.isFinite(monthlyRate) || monthlyRate < 0) {
      pushToast("Enter a valid non-negative monthly rate.", "error");
      return;
    }
    if (!Number.isFinite(allocationPercent) || allocationPercent <= 0 || allocationPercent > 100) {
      pushToast("Allocation must be greater than 0 and at most 100.", "error");
      return;
    }
    const payload = {
      fullName,
      roleTitle: memberForm.roleTitle.trim() || "Team member",
      monthlyRate: Math.round(monthlyRate),
      allocationPercent,
    };

    setSaving(true);
    try {
      if (memberEditor?.id) {
        const result = await apiRequest<{ member: TeamMember }>(
          `/api/team-members/${memberEditor.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
        updateActive((project) => ({
          ...project,
          members: project.members.map((member) =>
            member.id === result.member.id ? result.member : member,
          ),
        }));
        pushToast("Team member updated.", "success");
      } else {
        const result = await apiRequest<{ member: TeamMember }>("/api/team-members", {
          method: "POST",
          body: JSON.stringify({ ...payload, projectId: active.id }),
        });
        updateActive((project) => ({
          ...project,
          members: [...project.members, result.member],
        }));
        pushToast("Team member added.", "success");
      }
      setMemberEditor(null);
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteMember(member: TeamMember) {
    setConfirm({
      title: "Remove team member?",
      message: `${member.fullName} will be removed from this project. Tasks assigned to them become unassigned.`,
      action: async () => {
        setSaving(true);
        try {
          await apiRequest(`/api/team-members/${member.id}`, { method: "DELETE" });
          updateActive((project) => ({
            ...project,
            members: project.members.filter((item) => item.id !== member.id),
            tasks: project.tasks.map((task) =>
              task.assigneeId === member.id ? { ...task, assigneeId: null } : task,
            ),
          }));
          setConfirm(null);
          pushToast("Team member removed.", "success");
        } catch (requestError) {
          pushToast(errorMessage(requestError), "error");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function openCreateTask() {
    setTaskForm(emptyTaskForm());
    setTaskEditor({ id: null });
  }

  function openEditTask(task: BudgetTask) {
    setTaskForm({
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId ?? "",
      status: task.status,
      estimatedHours: String(task.estimatedHours),
      hourlyRate: String(task.hourlyRate),
      dueDate: task.dueDate ?? "",
    });
    setTaskEditor({ id: task.id });
  }

  async function saveTask() {
    if (!active) return;
    const title = taskForm.title.trim();
    const estimatedHours = Number(taskForm.estimatedHours || 0);
    const hourlyRate = Number(taskForm.hourlyRate || 0);
    if (title.length < 2) {
      pushToast("Task title must be at least 2 characters.", "error");
      return;
    }
    if (!Number.isFinite(estimatedHours) || estimatedHours < 0) {
      pushToast("Estimated hours must be a non-negative number.", "error");
      return;
    }
    if (!Number.isFinite(hourlyRate) || hourlyRate < 0) {
      pushToast("Hourly rate must be a non-negative amount.", "error");
      return;
    }
    const payload = {
      title,
      description: taskForm.description.trim(),
      assigneeId: taskForm.assigneeId || null,
      status: taskForm.status,
      estimatedHours,
      hourlyRate: Math.round(hourlyRate),
      dueDate: taskForm.dueDate || null,
    };

    setSaving(true);
    try {
      if (taskEditor?.id) {
        const result = await apiRequest<{ task: BudgetTask }>(
          `/api/tasks/${taskEditor.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
        updateActive((project) => ({
          ...project,
          tasks: project.tasks.map((task) =>
            task.id === result.task.id ? result.task : task,
          ),
        }));
        pushToast("Task updated.", "success");
      } else {
        const result = await apiRequest<{ task: BudgetTask }>("/api/tasks", {
          method: "POST",
          body: JSON.stringify({ ...payload, projectId: active.id }),
        });
        updateActive((project) => ({
          ...project,
          tasks: [...project.tasks, result.task],
        }));
        pushToast("Task created.", "success");
      }
      setTaskEditor(null);
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setSaving(false);
    }
  }

  async function setTaskStatus(task: BudgetTask, status: TaskStatus) {
    setSaving(true);
    try {
      const result = await apiRequest<{ task: BudgetTask }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      updateActive((project) => ({
        ...project,
        tasks: project.tasks.map((item) =>
          item.id === result.task.id ? result.task : item,
        ),
      }));
      pushToast("Task status updated.", "success");
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteTask(task: BudgetTask) {
    setConfirm({
      title: "Delete task?",
      message: `"${task.title}" will be permanently deleted.`,
      action: async () => {
        setSaving(true);
        try {
          await apiRequest(`/api/tasks/${task.id}`, { method: "DELETE" });
          updateActive((project) => ({
            ...project,
            tasks: project.tasks.filter((item) => item.id !== task.id),
          }));
          setConfirm(null);
          pushToast("Task deleted.", "success");
        } catch (requestError) {
          pushToast(errorMessage(requestError), "error");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function openCreateExpense() {
    setExpenseForm(emptyExpenseForm());
    setExpenseEditor({ id: null });
  }

  function openEditExpense(expense: BudgetExpense) {
    setExpenseForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      expenseDate: expense.expenseDate,
      isRecurring: expense.isRecurring,
      notes: expense.notes,
    });
    setExpenseEditor({ id: expense.id });
  }

  async function saveExpense() {
    if (!active) return;
    const title = expenseForm.title.trim();
    const amount = Number(expenseForm.amount);
    if (title.length < 2) {
      pushToast("Expense title must be at least 2 characters.", "error");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      pushToast("Expense amount must be greater than zero.", "error");
      return;
    }
    if (!expenseForm.expenseDate) {
      pushToast("Choose an expense date.", "error");
      return;
    }
    const payload = {
      title,
      category: expenseForm.category,
      amount: Math.round(amount),
      expenseDate: expenseForm.expenseDate,
      isRecurring: expenseForm.isRecurring,
      notes: expenseForm.notes.trim(),
    };

    setSaving(true);
    try {
      if (expenseEditor?.id) {
        const result = await apiRequest<{ expense: BudgetExpense }>(
          `/api/expenses/${expenseEditor.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
        updateActive((project) => ({
          ...project,
          expenses: project.expenses
            .map((expense) =>
              expense.id === result.expense.id ? result.expense : expense,
            )
            .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
        }));
        pushToast("Expense updated.", "success");
      } else {
        const result = await apiRequest<{ expense: BudgetExpense }>("/api/expenses", {
          method: "POST",
          body: JSON.stringify({ ...payload, projectId: active.id }),
        });
        updateActive((project) => ({
          ...project,
          expenses: [result.expense, ...project.expenses].sort((a, b) =>
            b.expenseDate.localeCompare(a.expenseDate),
          ),
        }));
        pushToast("Expense recorded.", "success");
      }
      setExpenseEditor(null);
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteExpense(expense: BudgetExpense) {
    setConfirm({
      title: "Delete expense?",
      message: `"${expense.title}" (${currency(expense.amount)}) will be permanently deleted.`,
      action: async () => {
        setSaving(true);
        try {
          await apiRequest(`/api/expenses/${expense.id}`, { method: "DELETE" });
          updateActive((project) => ({
            ...project,
            expenses: project.expenses.filter((item) => item.id !== expense.id),
          }));
          setConfirm(null);
          pushToast("Expense deleted.", "success");
        } catch (requestError) {
          pushToast(errorMessage(requestError), "error");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function exportCsv() {
    if (!active || !summary) return;
    const rows: Array<Array<string | number>> = [
      ["SmartManage budget report", active.name],
      ["Client", active.clientName || "—"],
      ["Status", PROJECT_STATUS_LABELS[active.status]],
      ["Approved budget (PKR)", active.approvedBudget],
      ["Recorded expenses (PKR)", summary.actual],
      ["Remaining (PKR)", summary.remaining],
      ["Utilization", `${summary.utilization.toFixed(2)}%`],
      [],
      ["Type", "Name", "Category / Role", "Amount (PKR)", "Date / Allocation"],
    ];
    for (const expense of active.expenses) {
      rows.push([
        "Expense",
        expense.title,
        expense.category,
        expense.amount,
        expense.expenseDate,
      ]);
    }
    for (const member of active.members) {
      rows.push([
        "Team",
        member.fullName,
        member.roleTitle,
        Math.round(member.monthlyRate * (member.allocationPercent / 100)),
        `${member.allocationPercent}% allocation`,
      ]);
    }
    for (const task of active.tasks) {
      rows.push([
        "Task",
        task.title,
        TASK_STATUS_LABELS[task.status],
        Math.round(task.estimatedHours * task.hourlyRate),
        task.dueDate ?? "No due date",
      ]);
    }
    downloadCsv(
      `${active.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "project"}-budget.csv`,
      rows,
    );
    pushToast("CSV report downloaded.", "success");
  }

  const title =
    tab === "overview"
      ? "Budget overview"
      : tab === "reports"
        ? "Financial reports"
        : `${TABS.find((item) => item.id === tab)?.label} management`;

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / BUDGET MAKER</span>
          <h1>{title}</h1>
          <p>Plan projects, people, tasks and real expenses in PKR.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn secondary" onClick={() => window.print()}>
            Print
          </button>
          <button type="button" className="btn primary" onClick={openCreateProject}>
            + New project
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Budget Maker sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? "tab active" : "tab"}
            onClick={() => setTab(item.id)}
            aria-current={tab === item.id ? "page" : undefined}
          >
            <span aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <section className="panel" aria-busy="true">
          <div className="skeleton skeleton-line short" />
          <div className="skeleton skeleton-block" />
        </section>
      ) : null}

      {!loading && loadError ? (
        <section className="panel error-panel">
          <h2>Workspace could not load</h2>
          <p>{loadError}</p>
          <button type="button" className="btn primary" onClick={() => void loadProjects()}>
            Try again
          </button>
        </section>
      ) : null}

      {!loading && !loadError && !active ? (
        <section className="panel empty-state large">
          <h2>Create your first project</h2>
          <p>
            Add an approved budget, then plan team members, tasks and expenses.
            Everything is saved to your private Supabase workspace.
          </p>
          <button type="button" className="btn primary" onClick={openCreateProject}>
            + Create project
          </button>
        </section>
      ) : null}

      {!loading && !loadError && active && summary ? (
        <>
          <div className="project-bar">
            <div>
              <small>ACTIVE PROJECT</small>
              <select
                value={active.id}
                onChange={(event) => setActiveId(event.target.value)}
                aria-label="Select active project"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
            <StatusBadge status={active.status} />
            <span className="project-client">{active.clientName || "No client name"}</span>
            <span className="project-dates">
              {formatDate(active.startDate)} – {formatDate(active.endDate)}
            </span>
          </div>

          {tab === "overview" ? (
            <>
              <section className="stat-grid">
                <article className="stat-card">
                  <span>Portfolio budget</span>
                  <strong>{currency(totals.allocated)}</strong>
                  <small>Across {projects.length} project(s)</small>
                </article>
                <article className="stat-card">
                  <span>Actual spending</span>
                  <strong>{currency(totals.actual)}</strong>
                  <small>Recorded expenses</small>
                </article>
                <article className={`stat-card ${totals.remaining < 0 ? "stat-warning" : "stat-positive"}`}>
                  <span>Budget remaining</span>
                  <strong>{currency(totals.remaining)}</strong>
                  <small>{totals.remaining < 0 ? "Portfolio over budget" : "Available allocation"}</small>
                </article>
                <article className="stat-card">
                  <span>Active resources</span>
                  <strong>{totals.teamMembers}</strong>
                  <small>{totals.totalTasks} tasks · {totals.completedTasks} completed</small>
                </article>
              </section>

              <div className="dashboard-two-col">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Project budget utilization</h2>
                      <p>Actual expenses compared with the approved project budget</p>
                    </div>
                    <strong className={summary.utilization > 100 ? "text-danger" : undefined}>
                      {percent(summary.utilization)}
                    </strong>
                  </div>
                  <div className="progress-track large">
                    <span
                      className={summary.utilization > 100 ? "over-budget" : undefined}
                      style={{ width: `${Math.min(100, Math.max(0, summary.utilization))}%` }}
                    />
                  </div>
                  <div className="financial-row">
                    <div>
                      <small>Approved budget</small>
                      <strong>{currency(summary.allocated)}</strong>
                    </div>
                    <div>
                      <small>Spent</small>
                      <strong>{currency(summary.actual)}</strong>
                    </div>
                    <div>
                      <small>Remaining</small>
                      <strong>{currency(summary.remaining)}</strong>
                    </div>
                  </div>
                  <p className="panel-note">
                    Remaining budget = approved budget − recorded expenses. Team
                    run-rate and task effort are estimates, not recorded cash.
                  </p>
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Task progress</h2>
                      <p>Completed tasks divided by total tasks</p>
                    </div>
                    <strong>{percent(summary.progress)}</strong>
                  </div>
                  <div className="progress-track large">
                    <span style={{ width: `${Math.min(100, summary.progress)}%` }} />
                  </div>
                  <div className="completion-row">
                    <div>
                      <small>Completed</small>
                      <strong>{summary.completedTasks}</strong>
                    </div>
                    <div>
                      <small>Open</small>
                      <strong>{summary.totalTasks - summary.completedTasks}</strong>
                    </div>
                    <div>
                      <small>Total</small>
                      <strong>{summary.totalTasks}</strong>
                    </div>
                  </div>
                </section>
              </div>

              <div className="dashboard-two-col">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Cost composition</h2>
                      <p>Estimated resource and effort costs</p>
                    </div>
                  </div>
                  <div className="cost-list">
                    <div>
                      <span>People (monthly run-rate)</span>
                      <strong>{currency(summary.teamMonthlyCost)}</strong>
                    </div>
                    <div>
                      <span>Task effort estimate</span>
                      <strong>{currency(summary.taskEstimate)}</strong>
                    </div>
                    <div>
                      <span>Recorded expenses</span>
                      <strong>{currency(summary.expenseTotal)}</strong>
                    </div>
                  </div>
                  <p className="panel-note">
                    Estimated cash forecast (recorded expenses + monthly team
                    run-rate): <b>{currency(summary.forecast)}</b>.
                  </p>
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Recent expenses</h2>
                      <p>Latest transactions for this project</p>
                    </div>
                    <button type="button" className="text-link" onClick={() => setTab("expenses")}>
                      View all →
                    </button>
                  </div>
                  {active.expenses.length ? (
                    <div className="compact-list">
                      {active.expenses.slice(0, 5).map((expense) => (
                        <div className="compact-row" key={expense.id}>
                          <div>
                            <strong>{expense.title}</strong>
                            <small>
                              {expense.category} · {formatDate(expense.expenseDate)}
                            </small>
                          </div>
                          <span>{currency(expense.amount)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      No expenses recorded yet.{" "}
                      <button type="button" className="text-link" onClick={openCreateExpense}>
                        Record one
                      </button>
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : null}

          {tab === "projects" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Project portfolio</h2>
                  <p>Create, edit and remove projects</p>
                </div>
                <button type="button" className="btn primary" onClick={openCreateProject}>
                  + Add project
                </button>
              </div>
              {projects.length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Project</th>
                        <th>Client</th>
                        <th>Status</th>
                        <th>Budget</th>
                        <th>Spent</th>
                        <th>Remaining</th>
                        <th aria-label="Actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((project) => {
                        const projectSummary = summarizeBudget(project);
                        return (
                          <tr key={project.id}>
                            <td>
                              <button
                                type="button"
                                className="table-title-button"
                                onClick={() => {
                                  setActiveId(project.id);
                                  setTab("overview");
                                }}
                              >
                                {project.name}
                              </button>
                              <small className="table-sub">
                                {project.tasks.length} tasks · {project.members.length} people
                              </small>
                            </td>
                            <td>{project.clientName || "—"}</td>
                            <td>
                              <StatusBadge status={project.status} />
                            </td>
                            <td>{currency(projectSummary.allocated)}</td>
                            <td>{currency(projectSummary.actual)}</td>
                            <td className={projectSummary.remaining < 0 ? "text-danger" : undefined}>
                              {currency(projectSummary.remaining)}
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="icon-button"
                                  onClick={() => openEditProject(project)}
                                  aria-label={`Edit ${project.name}`}
                                >
                                  ✎
                                </button>
                                <button
                                  type="button"
                                  className="icon-button danger"
                                  onClick={() => requestDeleteProject(project)}
                                  aria-label={`Delete ${project.name}`}
                                >
                                  ×
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">No projects yet.</div>
              )}
            </section>
          ) : null}

          {tab === "team" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Team &amp; resource planning</h2>
                  <p>People, roles, monthly rates and project allocation</p>
                </div>
                <button type="button" className="btn primary" onClick={openCreateMember}>
                  + Add member
                </button>
              </div>
              {active.members.length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Team member</th>
                        <th>Role</th>
                        <th>Monthly rate</th>
                        <th>Allocation</th>
                        <th>Allocated cost</th>
                        <th aria-label="Actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {active.members.map((member) => (
                        <tr key={member.id}>
                          <td>
                            <b>{member.fullName}</b>
                          </td>
                          <td>{member.roleTitle}</td>
                          <td>{currency(member.monthlyRate)}</td>
                          <td>{percent(member.allocationPercent, 0)}</td>
                          <td>
                            {currency(member.monthlyRate * (member.allocationPercent / 100))}
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => openEditMember(member)}
                                aria-label={`Edit ${member.fullName}`}
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                className="icon-button danger"
                                onClick={() => requestDeleteMember(member)}
                                aria-label={`Remove ${member.fullName}`}
                              >
                                ×
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  No team members yet. Add people and their project allocation.
                </div>
              )}
            </section>
          ) : null}

          {tab === "tasks" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Tasks &amp; activities</h2>
                  <p>Assign work, estimate effort and track delivery</p>
                </div>
                <button type="button" className="btn primary" onClick={openCreateTask}>
                  + Add task
                </button>
              </div>
              {active.tasks.length ? (
                <div className="task-list">
                  {active.tasks.map((task) => (
                    <article className="task-row" key={task.id}>
                      <div className="task-main">
                        <strong>{task.title}</strong>
                        <small>
                          {active.members.find((member) => member.id === task.assigneeId)?.fullName ??
                            "Unassigned"}{" "}
                          · {task.estimatedHours} hours · Due {formatDate(task.dueDate)}
                        </small>
                        {task.description ? <p>{task.description}</p> : null}
                      </div>
                      <select
                        value={task.status}
                        className={`status-select status-select-${task.status}`}
                        onChange={(event) =>
                          void setTaskStatus(task, event.target.value as TaskStatus)
                        }
                        aria-label={`Status for ${task.title}`}
                        disabled={saving}
                      >
                        {TASK_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {TASK_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                      <strong className="task-cost">
                        {currency(task.estimatedHours * task.hourlyRate)}
                      </strong>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => openEditTask(task)}
                          aria-label={`Edit ${task.title}`}
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          className="icon-button danger"
                          onClick={() => requestDeleteTask(task)}
                          aria-label={`Delete ${task.title}`}
                        >
                          ×
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  Add tasks and assign team members to estimate delivery costs.
                </div>
              )}
            </section>
          ) : null}

          {tab === "expenses" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Expense ledger</h2>
                  <p>Record one-time and recurring project expenses</p>
                </div>
                <button type="button" className="btn primary" onClick={openCreateExpense}>
                  + Record expense
                </button>
              </div>
              {active.expenses.length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th aria-label="Actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {active.expenses.map((expense) => (
                        <tr key={expense.id}>
                          <td>
                            <b>{expense.title}</b>
                            {expense.notes ? <small className="table-sub">{expense.notes}</small> : null}
                          </td>
                          <td>{expense.category}</td>
                          <td>{formatDate(expense.expenseDate)}</td>
                          <td>{expense.isRecurring ? "Recurring" : "One-time"}</td>
                          <td>{currency(expense.amount)}</td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => openEditExpense(expense)}
                                aria-label={`Edit ${expense.title}`}
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                className="icon-button danger"
                                onClick={() => requestDeleteExpense(expense)}
                                aria-label={`Delete ${expense.title}`}
                              >
                                ×
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  No expenses recorded yet.{" "}
                  <button type="button" className="text-link" onClick={openCreateExpense}>
                    Record the first expense
                  </button>
                </div>
              )}
              <div className="ledger-total">
                <span>Total actual spending</span>
                <strong>{currency(summary.actual)}</strong>
              </div>
            </section>
          ) : null}

          {tab === "reports" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Budget performance report</h2>
                  <p>Summary for {active.name}</p>
                </div>
                <div className="page-actions">
                  <button type="button" className="btn secondary" onClick={() => window.print()}>
                    Print / PDF
                  </button>
                  <button type="button" className="btn primary" onClick={exportCsv}>
                    Export CSV
                  </button>
                </div>
              </div>
              <div className="report-grid">
                <div>
                  <small>Approved budget</small>
                  <strong>{currency(summary.allocated)}</strong>
                </div>
                <div>
                  <small>Actual expenses</small>
                  <strong>{currency(summary.actual)}</strong>
                </div>
                <div>
                  <small>Remaining balance</small>
                  <strong>{currency(summary.remaining)}</strong>
                </div>
                <div>
                  <small>Monthly team run-rate</small>
                  <strong>{currency(summary.teamMonthlyCost)}</strong>
                </div>
                <div>
                  <small>Task estimate</small>
                  <strong>{currency(summary.taskEstimate)}</strong>
                </div>
                <div>
                  <small>Utilization</small>
                  <strong>{percent(summary.utilization)}</strong>
                </div>
              </div>
              <p className="panel-note">
                This report separates recorded cash expenses from estimated
                resource and task costs to avoid double counting. CSV export
                includes expenses, team allocation and task details. All values
                are PKR.
              </p>
            </section>
          ) : null}
        </>
      ) : null}

      {projectEditor ? (
        <Modal
          title={projectEditor.id ? "Edit project" : "Create project"}
          description="Approved budget and dates are used for financial reporting."
          onClose={() => setProjectEditor(null)}
        >
          <form
            className="modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveProject();
            }}
          >
            <label className="field">
              <span>Project name</span>
              <input
                required
                minLength={2}
                maxLength={140}
                value={projectForm.name}
                onChange={(event) =>
                  setProjectForm({ ...projectForm, name: event.target.value })
                }
                placeholder="e.g. Retail POS upgrade"
              />
            </label>
            <label className="field">
              <span>Client / SMB</span>
              <input
                maxLength={120}
                value={projectForm.clientName}
                onChange={(event) =>
                  setProjectForm({ ...projectForm, clientName: event.target.value })
                }
                placeholder="Client or business name"
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Approved budget (PKR)</span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  value={projectForm.approvedBudget}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, approvedBudget: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Status</span>
                <select
                  value={projectForm.status}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      status: event.target.value as ProjectStatus,
                    })
                  }
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {PROJECT_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Start date</span>
                <input
                  type="date"
                  value={projectForm.startDate}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, startDate: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>End date</span>
                <input
                  type="date"
                  value={projectForm.endDate}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, endDate: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setProjectEditor(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Saving…" : projectEditor.id ? "Save changes" : "Create project"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {memberEditor ? (
        <Modal
          title={memberEditor.id ? "Edit team member" : "Add team member"}
          onClose={() => setMemberEditor(null)}
        >
          <form
            className="modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveMember();
            }}
          >
            <label className="field">
              <span>Full name</span>
              <input
                required
                minLength={2}
                maxLength={120}
                value={memberForm.fullName}
                onChange={(event) =>
                  setMemberForm({ ...memberForm, fullName: event.target.value })
                }
              />
            </label>
            <label className="field">
              <span>Role</span>
              <input
                maxLength={80}
                value={memberForm.roleTitle}
                onChange={(event) =>
                  setMemberForm({ ...memberForm, roleTitle: event.target.value })
                }
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Monthly rate (PKR)</span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  value={memberForm.monthlyRate}
                  onChange={(event) =>
                    setMemberForm({ ...memberForm, monthlyRate: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Allocation (%)</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={100}
                  step={0.01}
                  value={memberForm.allocationPercent}
                  onChange={(event) =>
                    setMemberForm({
                      ...memberForm,
                      allocationPercent: event.target.value,
                    })
                  }
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setMemberEditor(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Saving…" : memberEditor.id ? "Save changes" : "Add member"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {taskEditor ? (
        <Modal
          title={taskEditor.id ? "Edit task" : "Create task"}
          onClose={() => setTaskEditor(null)}
        >
          <form
            className="modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveTask();
            }}
          >
            <label className="field">
              <span>Task title</span>
              <input
                required
                minLength={2}
                maxLength={200}
                value={taskForm.title}
                onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={taskForm.description}
                onChange={(event) =>
                  setTaskForm({ ...taskForm, description: event.target.value })
                }
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Assigned member</span>
                <select
                  value={taskForm.assigneeId}
                  onChange={(event) =>
                    setTaskForm({ ...taskForm, assigneeId: event.target.value })
                  }
                >
                  <option value="">Unassigned</option>
                  {active?.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Status</span>
                <select
                  value={taskForm.status}
                  onChange={(event) =>
                    setTaskForm({ ...taskForm, status: event.target.value as TaskStatus })
                  }
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {TASK_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Estimated hours</span>
                <input
                  type="number"
                  min={0}
                  step={0.25}
                  value={taskForm.estimatedHours}
                  onChange={(event) =>
                    setTaskForm({ ...taskForm, estimatedHours: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Hourly rate (PKR)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={taskForm.hourlyRate}
                  onChange={(event) =>
                    setTaskForm({ ...taskForm, hourlyRate: event.target.value })
                  }
                />
              </label>
            </div>
            <label className="field">
              <span>Due date</span>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setTaskEditor(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Saving…" : taskEditor.id ? "Save changes" : "Create task"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {expenseEditor ? (
        <Modal
          title={expenseEditor.id ? "Edit expense" : "Record expense"}
          onClose={() => setExpenseEditor(null)}
        >
          <form
            className="modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveExpense();
            }}
          >
            <label className="field">
              <span>Description</span>
              <input
                required
                minLength={2}
                maxLength={200}
                value={expenseForm.title}
                onChange={(event) =>
                  setExpenseForm({ ...expenseForm, title: event.target.value })
                }
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Category</span>
                <select
                  value={expenseForm.category}
                  onChange={(event) =>
                    setExpenseForm({ ...expenseForm, category: event.target.value })
                  }
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Amount (PKR)</span>
                <input
                  required
                  type="number"
                  min={1}
                  step={1}
                  value={expenseForm.amount}
                  onChange={(event) =>
                    setExpenseForm({ ...expenseForm, amount: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Date</span>
                <input
                  required
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(event) =>
                    setExpenseForm({ ...expenseForm, expenseDate: event.target.value })
                  }
                />
              </label>
              <label className="field checkbox-field">
                <input
                  type="checkbox"
                  checked={expenseForm.isRecurring}
                  onChange={(event) =>
                    setExpenseForm({
                      ...expenseForm,
                      isRecurring: event.target.checked,
                    })
                  }
                />
                <span>Recurring expense</span>
              </label>
            </div>
            <label className="field">
              <span>Notes (optional)</span>
              <textarea
                rows={2}
                maxLength={2000}
                value={expenseForm.notes}
                onChange={(event) =>
                  setExpenseForm({ ...expenseForm, notes: event.target.value })
                }
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setExpenseEditor(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Saving…" : expenseEditor.id ? "Save changes" : "Save expense"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          busy={saving}
          onCancel={() => setConfirm(null)}
          onConfirm={() => void confirm.action()}
        />
      ) : null}

      <p className="page-foot">
        SmartManage · Budget Maker · PKR reporting ·{" "}
        <Link href="/dashboard" className="text-link">
          Back to dashboard
        </Link>
      </p>
    </div>
  );
}
