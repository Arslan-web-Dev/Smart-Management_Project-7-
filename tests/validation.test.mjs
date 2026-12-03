import test from "node:test";
import assert from "node:assert/strict";
import {
  isUuid,
  parseAiRequest,
  parseAssessmentInput,
  parseExpenseInput,
  parseProjectInput,
  parseProjectPatch,
  parseTaskInput,
  parseTeamMemberInput,
} from "../lib/validation.ts";

const projectId = "11111111-1111-4111-8111-111111111111";
const memberId = "22222222-2222-4222-8222-222222222222";

test("project validation normalizes valid input", () => {
  const result = parseProjectInput({
    name: "  Retail POS upgrade  ",
    clientName: " Demo SMB ",
    status: "active",
    approvedBudget: "450000",
    startDate: "2026-01-01",
    endDate: "2026-06-30",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.name, "Retail POS upgrade");
  assert.equal(result.value.clientName, "Demo SMB");
  assert.equal(result.value.approvedBudget, 450000);
});

test("project validation rejects risky values", () => {
  assert.equal(
    parseProjectInput({
      name: "A",
      approvedBudget: 100,
      startDate: "2026-01-01",
      endDate: "2026-01-01",
    }).ok,
    false,
  );
  assert.equal(
    parseProjectInput({ name: "Valid", approvedBudget: -1 }).ok,
    false,
  );
  assert.equal(
    parseProjectInput({
      name: "Valid",
      approvedBudget: 100,
      startDate: "2026-02-30",
    }).ok,
    false,
  );
  assert.equal(
    parseProjectInput({
      name: "Valid",
      approvedBudget: 100,
      startDate: "2026-06-01",
      endDate: "2026-01-01",
    }).ok,
    false,
  );
  assert.equal(parseProjectInput([]).ok, false);
  assert.equal(parseProjectPatch({}).ok, false);
});

test("team member validation requires an owned project identifier and bounded allocation", () => {
  const result = parseTeamMemberInput({
    projectId,
    fullName: "Ayesha Khan",
    roleTitle: "Developer",
    monthlyRate: 120000,
    allocationPercent: 50,
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.projectId, projectId);
    assert.equal(result.value.allocationPercent, 50);
  }
  assert.equal(
    parseTeamMemberInput({
      projectId: "not-a-uuid",
      fullName: "Ayesha Khan",
      monthlyRate: 1,
      allocationPercent: 50,
    }).ok,
    false,
  );
  assert.equal(
    parseTeamMemberInput({
      projectId,
      fullName: "Ayesha Khan",
      monthlyRate: 1,
      allocationPercent: 0,
    }).ok,
    false,
  );
  assert.equal(
    parseTeamMemberInput({
      projectId,
      fullName: "Ayesha Khan",
      monthlyRate: 1,
      allocationPercent: 101,
    }).ok,
    false,
  );
});

test("task validation rejects unknown assignee shape and status", () => {
  const result = parseTaskInput({
    projectId,
    title: "Build checkout",
    description: "",
    assigneeId: memberId,
    status: "in_progress",
    estimatedHours: 12.5,
    hourlyRate: 2000,
    dueDate: "2026-03-01",
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.assigneeId, memberId);
    assert.equal(result.value.estimatedHours, 12.5);
  }
  assert.equal(
    parseTaskInput({ projectId, title: "Valid", status: "unknown" }).ok,
    false,
  );
  assert.equal(
    parseTaskInput({ projectId, title: "Valid", assigneeId: "abc" }).ok,
    false,
  );
  assert.equal(
    parseTaskInput({ projectId, title: "Valid", estimatedHours: -1 }).ok,
    false,
  );
});

test("expense validation rejects zero amounts and invalid dates", () => {
  const result = parseExpenseInput({
    projectId,
    title: "Shop deposit",
    category: "Operations",
    amount: 50000,
    expenseDate: "2026-01-15",
    isRecurring: false,
    notes: "Paid by bank transfer",
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.amount, 50000);

  assert.equal(
    parseExpenseInput({
      projectId,
      title: "Zero",
      category: "Other",
      amount: 0,
    }).ok,
    false,
  );
  assert.equal(
    parseExpenseInput({
      projectId,
      title: "Bad date",
      category: "Other",
      amount: 100,
      expenseDate: "2026-13-01",
    }).ok,
    false,
  );
  assert.equal(
    parseExpenseInput({
      projectId,
      title: "Sub-rupee",
      category: "Other",
      amount: 0.4,
    }).ok,
    false,
  );
});

test("assessment validation accepts bounded market assumptions", () => {
  const result = parseAssessmentInput({
    businessName: "Demo Store",
    category: "Grocery / General Store",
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
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.demand, 70);
    assert.equal(result.value.monthlyRevenue, 100000);
  }
  assert.equal(
    parseAssessmentInput({
      businessName: "Demo Store",
      category: "Grocery",
      city: "Vehari",
      demand: 101,
    }).ok,
    false,
  );
});

test("AI request validation rejects non-finite values and oversized payloads", () => {
  const result = parseAiRequest({
    businessName: "Demo Store",
    monthlyProfit: 45000,
    feasibilityScore: 72,
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.monthlyProfit, 45000);
  assert.equal(parseAiRequest({ monthlyProfit: "not-a-number" }).ok, false);
  assert.equal(
    parseAiRequest({ risk: 1, padding: "x".repeat(5000) }).ok,
    false,
  );
});

test("uuid helper only accepts canonical identifiers", () => {
  assert.equal(isUuid(projectId), true);
  assert.equal(isUuid("11111111-1111-1111-1111-111111111111"), false);
  assert.equal(isUuid("abc"), false);
});
