import type { BusinessInput } from "./calculations";
import type { ProjectStatus, TaskStatus } from "./budget";

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export type ProjectInput = {
  name: string;
  clientName: string;
  status: ProjectStatus;
  approvedBudget: number;
  startDate: string | null;
  endDate: string | null;
};

export type TeamMemberInput = {
  projectId: string;
  fullName: string;
  roleTitle: string;
  monthlyRate: number;
  allocationPercent: number;
};

export type TaskInput = {
  projectId: string;
  title: string;
  description: string;
  assigneeId: string | null;
  status: TaskStatus;
  estimatedHours: number;
  hourlyRate: number;
  dueDate: string | null;
};

export type ExpenseInput = {
  projectId: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  isRecurring: boolean;
  notes: string;
};

export type AiRequestInput = {
  businessName?: string;
  category?: string;
  city?: string;
  investment?: number;
  monthlyExpenses?: number;
  monthlyRevenue?: number;
  monthlyProfit?: number;
  startupCost?: number;
  rent?: number;
  demand?: number;
  competition?: number;
  risk?: number;
  roi?: number;
  feasibilityScore?: number;
  classification?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PROJECT_STATUS_SET = new Set<ProjectStatus>([
  "planning",
  "active",
  "on_hold",
  "completed",
]);
const TASK_STATUS_SET = new Set<TaskStatus>([
  "todo",
  "in_progress",
  "done",
  "blocked",
]);
const MAX_MONEY = 1_000_000_000_000;

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

function readOptionalString(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= maxLength ? trimmed : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readMoney(value: unknown, { positive = false } = {}): number | null {
  const number = readNumber(value);
  if (number === null || number < 0 || number > MAX_MONEY) return null;
  const rounded = Math.round(number);
  if (positive && rounded <= 0) return null;
  return rounded;
}

function readPercent(value: unknown): number | null {
  const number = readNumber(value);
  if (number === null || number <= 0 || number > 100) return null;
  return Math.round(number * 100) / 100;
}

function readDate(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }
  return value;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === "string" && PROJECT_STATUS_SET.has(value as ProjectStatus);
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && TASK_STATUS_SET.has(value as TaskStatus);
}

function validateProjectFields(
  body: Record<string, unknown>,
  requireCore: boolean,
): ValidationResult<ProjectInput> {
  const name = readString(body.name, 140);
  if (requireCore || body.name !== undefined) {
    if (!name || name.length < 2) {
      return fail("Project name must be between 2 and 140 characters.");
    }
  }

  let approvedBudget = 0;
  if (requireCore || body.approvedBudget !== undefined) {
    const parsed = readMoney(body.approvedBudget);
    if (parsed === null) {
      return fail("Approved budget must be a non-negative amount.");
    }
    approvedBudget = parsed;
  }

  const clientName = readOptionalString(body.clientName, 120);
  if (clientName === null) return fail("Client name must be 120 characters or fewer.");

  const status = body.status === undefined ? "planning" : body.status;
  if (body.status !== undefined && !isProjectStatus(status)) {
    return fail("Project status is not valid.");
  }

  const startDate = readDate(body.startDate);
  const endDate = readDate(body.endDate);
  if (startDate === undefined) return fail("Start date must be a valid date.");
  if (endDate === undefined) return fail("End date must be a valid date.");
  if (startDate && endDate && endDate < startDate) {
    return fail("End date cannot be before the start date.");
  }

  return {
    ok: true,
    value: {
      name: name ?? "",
      clientName: clientName ?? "",
      status: status as ProjectStatus,
      approvedBudget,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
    },
  };
}

export function parseProjectInput(body: unknown): ValidationResult<ProjectInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  return validateProjectFields(body, true);
}

export function parseProjectPatch(
  body: unknown,
): ValidationResult<Partial<ProjectInput>> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  const allowed = [
    "name",
    "clientName",
    "status",
    "approvedBudget",
    "startDate",
    "endDate",
  ];
  if (!allowed.some((key) => body[key] !== undefined)) {
    return fail("Provide at least one project field to update.");
  }
  const parsed = validateProjectFields(body, false);
  if (!parsed.ok) return parsed;

  const patch: Partial<ProjectInput> = {};
  if (body.name !== undefined) patch.name = parsed.value.name;
  if (body.clientName !== undefined) patch.clientName = parsed.value.clientName;
  if (body.status !== undefined) patch.status = parsed.value.status;
  if (body.approvedBudget !== undefined) {
    patch.approvedBudget = parsed.value.approvedBudget;
  }
  if (body.startDate !== undefined) patch.startDate = parsed.value.startDate;
  if (body.endDate !== undefined) patch.endDate = parsed.value.endDate;
  return { ok: true, value: patch };
}

export function parseTeamMemberInput(
  body: unknown,
): ValidationResult<TeamMemberInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  if (!isUuid(body.projectId)) return fail("A valid project is required.");

  const fullName = readString(body.fullName, 120);
  if (!fullName || fullName.length < 2) {
    return fail("Team member name must be between 2 and 120 characters.");
  }
  const roleTitle = readString(body.roleTitle ?? "Team member", 80);
  if (!roleTitle) return fail("Role title must be 80 characters or fewer.");

  const monthlyRate = readMoney(body.monthlyRate ?? 0);
  if (monthlyRate === null) return fail("Monthly rate must be a non-negative amount.");
  const allocationPercent = readPercent(body.allocationPercent ?? 100);
  if (allocationPercent === null) {
    return fail("Allocation must be greater than 0 and at most 100.");
  }
  return {
    ok: true,
    value: {
      projectId: body.projectId,
      fullName,
      roleTitle,
      monthlyRate,
      allocationPercent,
    },
  };
}

export function parseTeamMemberPatch(
  body: unknown,
): ValidationResult<Partial<Omit<TeamMemberInput, "projectId">>> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  const allowed = ["fullName", "roleTitle", "monthlyRate", "allocationPercent"];
  if (!allowed.some((key) => body[key] !== undefined)) {
    return fail("Provide at least one team member field to update.");
  }
  const patch: Partial<Omit<TeamMemberInput, "projectId">> = {};

  if (body.fullName !== undefined) {
    const fullName = readString(body.fullName, 120);
    if (!fullName || fullName.length < 2) {
      return fail("Team member name must be between 2 and 120 characters.");
    }
    patch.fullName = fullName;
  }
  if (body.roleTitle !== undefined) {
    const roleTitle = readString(body.roleTitle, 80);
    if (!roleTitle) return fail("Role title must be 80 characters or fewer.");
    patch.roleTitle = roleTitle;
  }
  if (body.monthlyRate !== undefined) {
    const monthlyRate = readMoney(body.monthlyRate);
    if (monthlyRate === null) {
      return fail("Monthly rate must be a non-negative amount.");
    }
    patch.monthlyRate = monthlyRate;
  }
  if (body.allocationPercent !== undefined) {
    const allocationPercent = readPercent(body.allocationPercent);
    if (allocationPercent === null) {
      return fail("Allocation must be greater than 0 and at most 100.");
    }
    patch.allocationPercent = allocationPercent;
  }
  return { ok: true, value: patch };
}

export function parseTaskInput(body: unknown): ValidationResult<TaskInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  if (!isUuid(body.projectId)) return fail("A valid project is required.");

  const title = readString(body.title, 200);
  if (!title || title.length < 2) {
    return fail("Task title must be between 2 and 200 characters.");
  }
  const description = readOptionalString(body.description, 2000);
  if (description === null) return fail("Task description must be 2000 characters or fewer.");

  let assigneeId: string | null = null;
  if (body.assigneeId !== undefined && body.assigneeId !== null && body.assigneeId !== "") {
    if (!isUuid(body.assigneeId)) return fail("Assignee is not valid.");
    assigneeId = body.assigneeId;
  }

  const status = body.status === undefined ? "todo" : body.status;
  if (!isTaskStatus(status)) return fail("Task status is not valid.");

  const estimatedHours = readNumber(body.estimatedHours ?? 0);
  if (estimatedHours === null || estimatedHours < 0 || estimatedHours > 100000) {
    return fail("Estimated hours must be a non-negative number.");
  }
  const hourlyRate = readMoney(body.hourlyRate ?? 0);
  if (hourlyRate === null) return fail("Hourly rate must be a non-negative amount.");

  const dueDate = readDate(body.dueDate);
  if (dueDate === undefined) return fail("Due date must be a valid date.");

  return {
    ok: true,
    value: {
      projectId: body.projectId,
      title,
      description,
      assigneeId,
      status,
      estimatedHours: Math.round(estimatedHours * 100) / 100,
      hourlyRate,
      dueDate: dueDate ?? null,
    },
  };
}

export function parseTaskPatch(
  body: unknown,
): ValidationResult<Partial<Omit<TaskInput, "projectId">>> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  const allowed = [
    "title",
    "description",
    "assigneeId",
    "status",
    "estimatedHours",
    "hourlyRate",
    "dueDate",
  ];
  if (!allowed.some((key) => body[key] !== undefined)) {
    return fail("Provide at least one task field to update.");
  }
  const patch: Partial<Omit<TaskInput, "projectId">> = {};

  if (body.title !== undefined) {
    const title = readString(body.title, 200);
    if (!title || title.length < 2) {
      return fail("Task title must be between 2 and 200 characters.");
    }
    patch.title = title;
  }
  if (body.description !== undefined) {
    const description = readOptionalString(body.description, 2000);
    if (description === null) {
      return fail("Task description must be 2000 characters or fewer.");
    }
    patch.description = description;
  }
  if (body.assigneeId !== undefined) {
    if (body.assigneeId === null || body.assigneeId === "") {
      patch.assigneeId = null;
    } else if (isUuid(body.assigneeId)) {
      patch.assigneeId = body.assigneeId;
    } else {
      return fail("Assignee is not valid.");
    }
  }
  if (body.status !== undefined) {
    if (!isTaskStatus(body.status)) return fail("Task status is not valid.");
    patch.status = body.status;
  }
  if (body.estimatedHours !== undefined) {
    const estimatedHours = readNumber(body.estimatedHours);
    if (estimatedHours === null || estimatedHours < 0 || estimatedHours > 100000) {
      return fail("Estimated hours must be a non-negative number.");
    }
    patch.estimatedHours = Math.round(estimatedHours * 100) / 100;
  }
  if (body.hourlyRate !== undefined) {
    const hourlyRate = readMoney(body.hourlyRate);
    if (hourlyRate === null) return fail("Hourly rate must be a non-negative amount.");
    patch.hourlyRate = hourlyRate;
  }
  if (body.dueDate !== undefined) {
    const dueDate = readDate(body.dueDate);
    if (dueDate === undefined) return fail("Due date must be a valid date.");
    patch.dueDate = dueDate;
  }
  return { ok: true, value: patch };
}

export function parseExpenseInput(body: unknown): ValidationResult<ExpenseInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  if (!isUuid(body.projectId)) return fail("A valid project is required.");

  const title = readString(body.title, 200);
  if (!title || title.length < 2) {
    return fail("Expense title must be between 2 and 200 characters.");
  }
  const category = readString(body.category, 80);
  if (!category) return fail("Expense category is required.");
  const amount = readMoney(body.amount, { positive: true });
  if (amount === null) return fail("Expense amount must be greater than zero.");

  const today = new Date().toISOString().slice(0, 10);
  const expenseDate = readDate(body.expenseDate ?? today);
  if (expenseDate === undefined || expenseDate === null) {
    return fail("Expense date must be a valid date.");
  }
  const notes = readOptionalString(body.notes, 2000);
  if (notes === null) return fail("Notes must be 2000 characters or fewer.");

  return {
    ok: true,
    value: {
      projectId: body.projectId,
      title,
      category,
      amount,
      expenseDate,
      isRecurring: body.isRecurring === true,
      notes,
    },
  };
}

export function parseExpensePatch(
  body: unknown,
): ValidationResult<Partial<Omit<ExpenseInput, "projectId">>> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  const allowed = [
    "title",
    "category",
    "amount",
    "expenseDate",
    "isRecurring",
    "notes",
  ];
  if (!allowed.some((key) => body[key] !== undefined)) {
    return fail("Provide at least one expense field to update.");
  }
  const patch: Partial<Omit<ExpenseInput, "projectId">> = {};

  if (body.title !== undefined) {
    const title = readString(body.title, 200);
    if (!title || title.length < 2) {
      return fail("Expense title must be between 2 and 200 characters.");
    }
    patch.title = title;
  }
  if (body.category !== undefined) {
    const category = readString(body.category, 80);
    if (!category) return fail("Expense category is required.");
    patch.category = category;
  }
  if (body.amount !== undefined) {
    const amount = readMoney(body.amount, { positive: true });
    if (amount === null) return fail("Expense amount must be greater than zero.");
    patch.amount = amount;
  }
  if (body.expenseDate !== undefined) {
    const expenseDate = readDate(body.expenseDate);
    if (expenseDate === undefined || expenseDate === null) {
      return fail("Expense date must be a valid date.");
    }
    patch.expenseDate = expenseDate;
  }
  if (body.isRecurring !== undefined) {
    if (typeof body.isRecurring !== "boolean") {
      return fail("Recurring flag must be true or false.");
    }
    patch.isRecurring = body.isRecurring;
  }
  if (body.notes !== undefined) {
    const notes = readOptionalString(body.notes, 2000);
    if (notes === null) return fail("Notes must be 2000 characters or fewer.");
    patch.notes = notes;
  }
  return { ok: true, value: patch };
}

const BUSINESS_NUMERIC_FIELDS = [
  "investment",
  "shopDeposit",
  "renovation",
  "equipment",
  "initialStock",
  "registration",
  "rent",
  "salaries",
  "utilities",
  "inventory",
  "marketing",
  "otherExpenses",
  "monthlyRevenue",
] as const;

export function parseAssessmentInput(body: unknown): ValidationResult<BusinessInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");

  const businessName = readString(body.businessName, 100);
  if (!businessName || businessName.length < 2) {
    return fail("Business name must be between 2 and 100 characters.");
  }
  const category = readString(body.category, 80);
  if (!category) return fail("Business category is required.");
  const city = readString(body.city, 80);
  if (!city) return fail("City or locality is required.");

  const numericValues: Record<string, number> = {};
  for (const key of BUSINESS_NUMERIC_FIELDS) {
    const value = readMoney(body[key]);
    if (value === null) {
      return fail("Financial values must be non-negative amounts.");
    }
    numericValues[key] = value;
  }

  const assumptions: Record<string, number> = {};
  for (const key of ["demand", "competition", "risk"] as const) {
    const value = readNumber(body[key]);
    if (value === null || value < 0 || value > 100) {
      return fail("Demand, competition and risk must be between 0 and 100.");
    }
    assumptions[key] = Math.round(value);
  }

  return {
    ok: true,
    value: {
      businessName,
      category,
      city,
      investment: numericValues.investment,
      shopDeposit: numericValues.shopDeposit,
      renovation: numericValues.renovation,
      equipment: numericValues.equipment,
      initialStock: numericValues.initialStock,
      registration: numericValues.registration,
      rent: numericValues.rent,
      salaries: numericValues.salaries,
      utilities: numericValues.utilities,
      inventory: numericValues.inventory,
      marketing: numericValues.marketing,
      otherExpenses: numericValues.otherExpenses,
      monthlyRevenue: numericValues.monthlyRevenue,
      demand: assumptions.demand,
      competition: assumptions.competition,
      risk: assumptions.risk,
    },
  };
}

export function parseAiRequest(body: unknown): ValidationResult<AiRequestInput> {
  if (!isRecord(body)) return fail("Request body must be a JSON object.");
  if (JSON.stringify(body).length > 4000) {
    return fail("Request payload is too large.");
  }

  const input: AiRequestInput = {};
  const textFields = [
    ["businessName", 100],
    ["category", 80],
    ["city", 80],
    ["classification", 40],
  ] as const;
  for (const [key, maxLength] of textFields) {
    if (body[key] !== undefined) {
      const value = readString(body[key], maxLength);
      if (value) input[key] = value;
    }
  }

  const numberFields = [
    "investment",
    "monthlyExpenses",
    "monthlyRevenue",
    "monthlyProfit",
    "startupCost",
    "rent",
    "demand",
    "competition",
    "risk",
    "roi",
    "feasibilityScore",
  ] as const;
  for (const key of numberFields) {
    if (body[key] !== undefined) {
      const value = readNumber(body[key]);
      if (value === null || Math.abs(value) > MAX_MONEY) {
        return fail("Numeric values must be finite amounts.");
      }
      input[key] = value;
    }
  }
  return { ok: true, value: input };
}

export function parseProjectIdQuery(value: string | null): ValidationResult<string> {
  if (!isUuid(value)) return fail("A valid project id is required.");
  return { ok: true, value };
}
