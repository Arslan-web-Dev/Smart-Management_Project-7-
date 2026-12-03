export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type TaskStatus = "todo" | "in_progress" | "done" | "blocked";

export type TeamMember = {
  id: string;
  projectId: string;
  fullName: string;
  roleTitle: string;
  monthlyRate: number;
  allocationPercent: number;
  createdAt: string;
};

export type BudgetTask = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId: string | null;
  status: TaskStatus;
  estimatedHours: number;
  hourlyRate: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BudgetExpense = {
  id: string;
  projectId: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  isRecurring: boolean;
  notes: string;
  createdAt: string;
};

export type BudgetProject = {
  id: string;
  name: string;
  clientName: string;
  status: ProjectStatus;
  approvedBudget: number;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  members: TeamMember[];
  tasks: BudgetTask[];
  expenses: BudgetExpense[];
};

export type BudgetSummary = {
  allocated: number;
  actual: number;
  remaining: number;
  utilization: number;
  teamMonthlyCost: number;
  taskEstimate: number;
  expenseTotal: number;
  forecast: number;
  totalTasks: number;
  completedTasks: number;
  progress: number;
};

export const PROJECT_STATUSES: ProjectStatus[] = [
  "planning",
  "active",
  "on_hold",
  "completed",
];

export const TASK_STATUSES: TaskStatus[] = [
  "todo",
  "in_progress",
  "done",
  "blocked",
];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  blocked: "Blocked",
};

export const EXPENSE_CATEGORIES = [
  "People",
  "Equipment",
  "Software & Cloud",
  "Infrastructure",
  "Marketing",
  "Travel",
  "Operations",
  "Other",
] as const;

export function safeNumber(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function summarizeBudget(project: BudgetProject): BudgetSummary {
  const allocated = safeNumber(project.approvedBudget);
  const expenseTotal = project.expenses.reduce(
    (sum, expense) => sum + safeNumber(expense.amount),
    0,
  );
  const teamMonthlyCost = project.members.reduce(
    (sum, member) =>
      sum +
      safeNumber(member.monthlyRate) * (safeNumber(member.allocationPercent) / 100),
    0,
  );
  const taskEstimate = project.tasks.reduce(
    (sum, task) => sum + safeNumber(task.estimatedHours) * safeNumber(task.hourlyRate),
    0,
  );
  const totalTasks = project.tasks.length;
  const completedTasks = project.tasks.filter((task) => task.status === "done").length;
  const actual = expenseTotal;
  return {
    allocated,
    actual,
    remaining: allocated - actual,
    utilization: allocated > 0 ? (actual / allocated) * 100 : 0,
    teamMonthlyCost,
    taskEstimate,
    expenseTotal,
    forecast: actual + teamMonthlyCost,
    totalTasks,
    completedTasks,
    progress: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
  };
}

export function budgetUtilization(expenses: number, budget: number): number {
  const safeBudget = safeNumber(budget);
  if (safeBudget === 0) return 0;
  return (safeNumber(expenses) / safeBudget) * 100;
}

export function projectProgress(completedTasks: number, totalTasks: number): number {
  if (totalTasks <= 0) return 0;
  return (Math.max(0, completedTasks) / totalTasks) * 100;
}

export function portfolioTotals(projects: BudgetProject[]) {
  return projects.reduce(
    (totals, project) => {
      const summary = summarizeBudget(project);
      totals.allocated += summary.allocated;
      totals.actual += summary.actual;
      totals.remaining += summary.remaining;
      totals.teamMembers += project.members.length;
      totals.totalTasks += summary.totalTasks;
      totals.completedTasks += summary.completedTasks;
      return totals;
    },
    {
      allocated: 0,
      actual: 0,
      remaining: 0,
      teamMembers: 0,
      totalTasks: 0,
      completedTasks: 0,
    },
  );
}

export const currency = (amount: number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);

export const compactCurrency = (amount: number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number.isFinite(amount) ? amount : 0);
