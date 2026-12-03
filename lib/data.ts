import type {
  BudgetExpense,
  BudgetProject,
  BudgetTask,
  ProjectStatus,
  TaskStatus,
  TeamMember,
} from "./budget";
import type { AssessmentResult, BusinessInput } from "./calculations";

export const PROJECT_SELECT = `
  id,
  name,
  client_name,
  status,
  approved_budget,
  start_date,
  end_date,
  created_at,
  updated_at,
  budget_team_members (id, project_id, full_name, role_title, monthly_rate, allocation_percent, created_at),
  budget_tasks (id, project_id, title, description, assignee_id, status, estimated_hours, hourly_rate, due_date, created_at, updated_at),
  budget_expenses (id, project_id, title, category, amount, expense_date, is_recurring, notes, created_at)
`;

export const MEMBER_COLUMNS =
  "id, project_id, full_name, role_title, monthly_rate, allocation_percent, created_at";
export const TASK_COLUMNS =
  "id, project_id, title, description, assignee_id, status, estimated_hours, hourly_rate, due_date, created_at, updated_at";
export const EXPENSE_COLUMNS =
  "id, project_id, title, category, amount, expense_date, is_recurring, notes, created_at";
export const ASSESSMENT_COLUMNS =
  "id, business_name, category, city, input_data, result_data, created_at";

type NumericValue = number | string | null | undefined;

type MemberRow = {
  id: string;
  project_id: string;
  full_name: string;
  role_title: string;
  monthly_rate: NumericValue;
  allocation_percent: NumericValue;
  created_at: string | null;
};

type TaskRow = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  status: string;
  estimated_hours: NumericValue;
  hourly_rate: NumericValue;
  due_date: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type ExpenseRow = {
  id: string;
  project_id: string;
  title: string;
  category: string;
  amount: NumericValue;
  expense_date: string;
  is_recurring: boolean | null;
  notes: string | null;
  created_at: string | null;
};

export type ProjectRow = {
  id: string;
  name: string;
  client_name: string | null;
  status: string;
  approved_budget: NumericValue;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
  updated_at: string | null;
  budget_team_members?: MemberRow[] | null;
  budget_tasks?: TaskRow[] | null;
  budget_expenses?: ExpenseRow[] | null;
};

export type AssessmentRow = {
  id: string;
  business_name: string;
  category: string;
  city: string;
  input_data: BusinessInput;
  result_data: AssessmentResult;
  created_at: string;
};

function numberValue(value: NumericValue): number {
  const parsed = typeof value === "string" ? Number(value) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : 0;
}

function mapMember(row: MemberRow): TeamMember {
  return {
    id: row.id,
    projectId: row.project_id,
    fullName: row.full_name,
    roleTitle: row.role_title,
    monthlyRate: numberValue(row.monthly_rate),
    allocationPercent: numberValue(row.allocation_percent),
    createdAt: row.created_at ?? new Date(0).toISOString(),
  };
}

function mapTask(row: TaskRow): BudgetTask {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description ?? "",
    assigneeId: row.assignee_id,
    status: (row.status as TaskStatus) ?? "todo",
    estimatedHours: numberValue(row.estimated_hours),
    hourlyRate: numberValue(row.hourly_rate),
    dueDate: row.due_date,
    createdAt: row.created_at ?? new Date(0).toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date(0).toISOString(),
  };
}

function mapExpense(row: ExpenseRow): BudgetExpense {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    category: row.category,
    amount: numberValue(row.amount),
    expenseDate: row.expense_date,
    isRecurring: row.is_recurring === true,
    notes: row.notes ?? "",
    createdAt: row.created_at ?? new Date(0).toISOString(),
  };
}

export function mapProject(row: ProjectRow): BudgetProject {
  return {
    id: row.id,
    name: row.name,
    clientName: row.client_name ?? "",
    status: (row.status as ProjectStatus) ?? "planning",
    approvedBudget: numberValue(row.approved_budget),
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at ?? new Date(0).toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date(0).toISOString(),
    members: (row.budget_team_members ?? [])
      .map(mapMember)
      .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    tasks: (row.budget_tasks ?? []).map(mapTask),
    expenses: (row.budget_expenses ?? [])
      .map(mapExpense)
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
  };
}

export function mapAssessment(row: AssessmentRow): AssessmentResult {
  const stored = row.result_data;
  return {
    ...stored,
    id: row.id,
    createdAt: row.created_at,
    input: row.input_data ?? stored.input,
  };
}

export function mapMemberResponse(row: unknown): TeamMember {
  return mapMember(row as MemberRow);
}

export function mapTaskResponse(row: unknown): BudgetTask {
  return mapTask(row as TaskRow);
}

export function mapExpenseResponse(row: unknown): BudgetExpense {
  return mapExpense(row as ExpenseRow);
}
