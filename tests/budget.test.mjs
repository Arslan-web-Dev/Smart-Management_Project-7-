import test from "node:test";
import assert from "node:assert/strict";
import { summarizeBudget, demoProjects } from "../lib/budget.ts";

test("budget summary separates actual expenses from estimates", () => {
  const result = summarizeBudget(demoProjects[0]);
  assert.equal(result.allocated, 1250000);
  assert.equal(result.actual, 117500);
  assert.equal(result.remaining, 1132500);
  assert.equal(result.teamCost, 120000 * .4 + 150000 + 95000 * .6 + 85000 * .5);
  assert.equal(result.expenseTotal, result.actual);
});

test("zero budget does not produce an invalid utilization percentage", () => {
  const result = summarizeBudget({ ...demoProjects[0], budget: 0, expenses: [] });
  assert.equal(result.utilization, 0);
  assert.equal(result.remaining, 0);
});

test("over-budget projects retain a negative remaining balance", () => {
  const result = summarizeBudget({ ...demoProjects[0], budget: 100, expenses: [{ id: "x", title: "Cost", category: "Other", amount: 250, date: "2026-12-02", recurring: false }] });
  assert.equal(result.remaining, -150);
  assert.equal(result.utilization, 100);
});
