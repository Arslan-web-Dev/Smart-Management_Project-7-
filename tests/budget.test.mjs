import test from "node:test";
import assert from "node:assert/strict";
import {
  budgetUtilization,
  portfolioTotals,
  projectProgress,
  safeNumber,
  summarizeBudget,
} from "../lib/budget.ts";

function project(overrides = {}) {
  return {
    id: "project-1",
    name: "Retail upgrade",
    clientName: "Demo SMB",
    status: "active",
    approvedBudget: 1_000_000,
    startDate: "2026-01-01",
    endDate: "2026-06-30",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-02-01T00:00:00.000Z",
    members: [
      {
        id: "member-1",
        projectId: "project-1",
        fullName: "Ayesha Khan",
        roleTitle: "Developer",
        monthlyRate: 120_000,
        allocationPercent: 50,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    tasks: [
      {
        id: "task-1",
        projectId: "project-1",
        title: "Build checkout",
        description: "",
        assigneeId: "member-1",
        status: "done",
        estimatedHours: 10,
        hourlyRate: 2_000,
        dueDate: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
      {
        id: "task-2",
        projectId: "project-1",
        title: "Train staff",
        description: "",
        assigneeId: null,
        status: "todo",
        estimatedHours: 5,
        hourlyRate: 2_000,
        dueDate: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ],
    expenses: [
      {
        id: "expense-1",
        projectId: "project-1",
        title: "Hardware",
        category: "Equipment",
        amount: 250_000,
        expenseDate: "2026-01-15",
        isRecurring: false,
        notes: "",
        createdAt: "2026-01-15T00:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

test("summarizeBudget separates actual expenses from run-rate and task estimates", () => {
  const summary = summarizeBudget(project());
  assert.equal(summary.allocated, 1_000_000);
  assert.equal(summary.actual, 250_000);
  assert.equal(summary.expenseTotal, 250_000);
  assert.equal(summary.remaining, 750_000);
  assert.equal(summary.utilization, 25);
  assert.equal(summary.teamMonthlyCost, 60_000);
  assert.equal(summary.taskEstimate, 30_000);
  assert.equal(summary.forecast, 310_000);
  assert.equal(summary.totalTasks, 2);
  assert.equal(summary.completedTasks, 1);
  assert.equal(summary.progress, 50);
});

test("zero budget and zero tasks produce safe values", () => {
  const summary = summarizeBudget(
    project({ approvedBudget: 0, members: [], tasks: [], expenses: [] }),
  );
  assert.equal(summary.utilization, 0);
  assert.equal(summary.remaining, 0);
  assert.equal(summary.progress, 0);
  assert.equal(summary.forecast, 0);
});

test("over-budget projects keep a negative balance and can exceed 100% utilization", () => {
  const summary = summarizeBudget(
    project({
      approvedBudget: 100,
      members: [],
      tasks: [],
      expenses: [
        {
          id: "expense-x",
          projectId: "project-1",
          title: "Cost",
          category: "Other",
          amount: 250,
          expenseDate: "2026-02-01",
          isRecurring: false,
          notes: "",
          createdAt: "2026-02-01T00:00:00.000Z",
        },
      ],
    }),
  );
  assert.equal(summary.remaining, -150);
  assert.equal(summary.utilization, 250);
});

test("portfolioTotals aggregates every project without mutating inputs", () => {
  const first = project();
  const second = project({
    id: "project-2",
    approvedBudget: 500_000,
    expenses: [],
    tasks: [],
    members: [],
  });
  const before = JSON.stringify(first);
  const totals = portfolioTotals([first, second]);
  assert.equal(totals.allocated, 1_500_000);
  assert.equal(totals.actual, 250_000);
  assert.equal(totals.remaining, 1_250_000);
  assert.equal(totals.teamMembers, 1);
  assert.equal(totals.totalTasks, 2);
  assert.equal(totals.completedTasks, 1);
  assert.equal(JSON.stringify(first), before);
});

test("small financial helpers reject invalid numbers", () => {
  assert.equal(safeNumber(Number.NaN), 0);
  assert.equal(safeNumber(-5), 0);
  assert.equal(budgetUtilization(10, 0), 0);
  assert.equal(budgetUtilization(10, 100), 10);
  assert.equal(projectProgress(1, 4), 25);
  assert.equal(projectProgress(1, 0), 0);
});
