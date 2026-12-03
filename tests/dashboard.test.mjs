import test from "node:test";
import assert from "node:assert/strict";
import { buildDashboard } from "../lib/dashboard.ts";

function makeProject(overrides = {}) {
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
        monthlyRate: 100_000,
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
        updatedAt: "2026-01-03T00:00:00.000Z",
      },
      {
        id: "task-2",
        projectId: "project-1",
        title: "Train staff",
        description: "",
        assigneeId: null,
        status: "blocked",
        estimatedHours: 5,
        hourlyRate: 2_000,
        dueDate: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-04T00:00:00.000Z",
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

function makeAssessment(overrides = {}) {
  return {
    id: "assessment-1",
    createdAt: "2026-02-02T00:00:00.000Z",
    input: {
      businessName: "Demo Store",
      category: "Grocery",
      city: "Vehari",
      investment: 500000,
      shopDeposit: 50000,
      renovation: 25000,
      equipment: 25000,
      initialStock: 50000,
      registration: 5000,
      rent: 10000,
      salaries: 15000,
      utilities: 3000,
      inventory: 30000,
      marketing: 2000,
      otherExpenses: 1000,
      monthlyRevenue: 100000,
      demand: 70,
      competition: 40,
      risk: 30,
    },
    startupCost: 155000,
    monthlyExpenses: 61000,
    monthlyProfit: 39000,
    annualProfit: 468000,
    profitMargin: 39,
    roi: 301.94,
    paybackMonths: 3.97,
    feasibilityScore: 72,
    classification: "Moderately Feasible",
    factorScores: [],
    recommendations: [],
    assumptions: [],
    ...overrides,
  };
}

test("dashboard totals come from project and assessment records", () => {
  const dashboard = buildDashboard([makeProject()], [makeAssessment()]);
  assert.equal(dashboard.totals.projects, 1);
  assert.equal(dashboard.totals.assessments, 1);
  assert.equal(dashboard.totals.allocatedBudget, 1_000_000);
  assert.equal(dashboard.totals.totalExpenses, 250_000);
  assert.equal(dashboard.totals.remainingBudget, 750_000);
  assert.equal(dashboard.totals.teamMembers, 1);
  assert.equal(dashboard.totals.totalTasks, 2);
  assert.equal(dashboard.totals.completedTasks, 1);
  assert.equal(dashboard.totals.pendingTasks, 1);
  assert.equal(dashboard.totals.teamMonthlyCost, 50_000);
  assert.equal(dashboard.totals.taskEstimate, 30_000);
  assert.equal(dashboard.totals.utilization, 25);
});

test("dashboard activity is newest first and limited", () => {
  const dashboard = buildDashboard([makeProject()], [makeAssessment()]);
  assert.equal(dashboard.recentActivities.length, 5);
  assert.equal(dashboard.recentActivities[0].type, "assessment");
  const dates = dashboard.recentActivities.map((item) =>
    new Date(item.date).getTime(),
  );
  assert.deepEqual(dates, [...dates].sort((a, b) => b - a));
});

test("dashboard status breakdown includes every supported status", () => {
  const dashboard = buildDashboard(
    [
      makeProject(),
      makeProject({
        id: "project-2",
        name: "Closed project",
        status: "completed",
        expenses: [],
        tasks: [],
        members: [],
      }),
    ],
    [],
  );
  assert.deepEqual(dashboard.statusBreakdown, [
    { status: "planning", count: 0 },
    { status: "active", count: 1 },
    { status: "on_hold", count: 0 },
    { status: "completed", count: 1 },
  ]);
});

test("empty dashboard returns zeroed totals instead of failing", () => {
  const dashboard = buildDashboard([], []);
  assert.equal(dashboard.totals.projects, 0);
  assert.equal(dashboard.totals.allocatedBudget, 0);
  assert.equal(dashboard.totals.utilization, 0);
  assert.deepEqual(dashboard.recentActivities, []);
  assert.deepEqual(dashboard.recentProjects, []);
  assert.equal(dashboard.statusBreakdown.length, 4);
});
