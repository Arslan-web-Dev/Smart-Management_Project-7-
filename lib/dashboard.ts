import { summarizeBudget } from "./budget.ts";
import type { BudgetProject } from "./budget.ts";
import type { AssessmentResult } from "./calculations.ts";

export type ActivityType = "expense" | "task" | "assessment" | "project";
export type ActivityStatus = "success" | "warning" | "info";

export type DashboardActivity = {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  date: string;
  amount: number | null;
  status: ActivityStatus;
};

export type DashboardData = {
  totals: {
    projects: number;
    allocatedBudget: number;
    totalExpenses: number;
    remainingBudget: number;
    teamMembers: number;
    pendingTasks: number;
    completedTasks: number;
    totalTasks: number;
    assessments: number;
    utilization: number;
    teamMonthlyCost: number;
    taskEstimate: number;
  };
  recentProjects: Array<{
    id: string;
    name: string;
    status: string;
    approvedBudget: number;
    spent: number;
    remaining: number;
    progress: number;
  }>;
  recentActivities: DashboardActivity[];
  projectProgress: Array<{
    id: string;
    name: string;
    progress: number;
    allocated: number;
    spent: number;
  }>;
  statusBreakdown: Array<{ status: string; count: number }>;
};

export function buildDashboard(
  projects: BudgetProject[],
  assessments: AssessmentResult[],
): DashboardData {
  const totals = projects.reduce(
    (accumulator, project) => {
      const summary = summarizeBudget(project);
      accumulator.allocatedBudget += summary.allocated;
      accumulator.totalExpenses += summary.actual;
      accumulator.remainingBudget += summary.remaining;
      accumulator.teamMembers += project.members.length;
      accumulator.totalTasks += summary.totalTasks;
      accumulator.completedTasks += summary.completedTasks;
      accumulator.teamMonthlyCost += summary.teamMonthlyCost;
      accumulator.taskEstimate += summary.taskEstimate;
      return accumulator;
    },
    {
      allocatedBudget: 0,
      totalExpenses: 0,
      remainingBudget: 0,
      teamMembers: 0,
      totalTasks: 0,
      completedTasks: 0,
      teamMonthlyCost: 0,
      taskEstimate: 0,
    },
  );

  const activities: DashboardActivity[] = [];
  for (const project of projects) {
    activities.push({
      id: `project-${project.id}`,
      type: "project",
      title: project.name,
      detail: `Project ${project.status.replace("_", " ")}`,
      date: project.updatedAt,
      amount: null,
      status: project.status === "completed" ? "success" : "info",
    });
    for (const expense of project.expenses) {
      activities.push({
        id: `expense-${expense.id}`,
        type: "expense",
        title: expense.title,
        detail: `${project.name} · ${expense.category}`,
        date: expense.expenseDate,
        amount: expense.amount,
        status: "info",
      });
    }
    for (const task of project.tasks) {
      activities.push({
        id: `task-${task.id}`,
        type: "task",
        title: task.title,
        detail: `${project.name} · ${task.status.replace("_", " ")}`,
        date: task.updatedAt,
        amount: null,
        status: task.status === "done" ? "success" : task.status === "blocked" ? "warning" : "info",
      });
    }
  }
  for (const assessment of assessments) {
    activities.push({
      id: `assessment-${assessment.id}`,
      type: "assessment",
      title: assessment.input.businessName,
      detail: `Feasibility ${assessment.feasibilityScore}/100 · ${assessment.classification}`,
      date: assessment.createdAt,
      amount: assessment.startupCost,
      status: assessment.feasibilityScore >= 60 ? "success" : "warning",
    });
  }
  activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const statuses = ["planning", "active", "on_hold", "completed"];
  const statusBreakdown = statuses.map((status) => ({
    status,
    count: projects.filter((project) => project.status === status).length,
  }));

  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5)
    .map((project) => {
      const summary = summarizeBudget(project);
      return {
        id: project.id,
        name: project.name,
        status: project.status,
        approvedBudget: summary.allocated,
        spent: summary.actual,
        remaining: summary.remaining,
        progress: summary.progress,
      };
    });

  return {
    totals: {
      projects: projects.length,
      ...totals,
      pendingTasks: Math.max(0, totals.totalTasks - totals.completedTasks),
      assessments: assessments.length,
      utilization:
        totals.allocatedBudget > 0
          ? (totals.totalExpenses / totals.allocatedBudget) * 100
          : 0,
    },
    recentProjects,
    recentActivities: activities.slice(0, 8),
    projectProgress: recentProjects.slice(0, 5).map((project) => ({
      id: project.id,
      name: project.name,
      progress: project.progress,
      allocated: project.approvedBudget,
      spent: project.spent,
    })),
    statusBreakdown,
  };
}
