import test from "node:test";
import assert from "node:assert/strict";
import {calculateAssessment} from "../lib/calculations.ts";
const input={businessName:"Demo Store",category:"Grocery",city:"Vehari",investment:500000,shopDeposit:50000,renovation:25000,equipment:25000,initialStock:50000,registration:5000,rent:10000,salaries:15000,utilities:3000,inventory:30000,marketing:2000,otherExpenses:1000,monthlyRevenue:100000,demand:70,competition:40,risk:30};
test("calculates startup and monthly totals",()=>{const r=calculateAssessment(input);assert.equal(r.startupCost,155000);assert.equal(r.monthlyExpenses,61000);assert.equal(r.monthlyProfit,39000);});
test("returns a bounded feasibility score",()=>{const r=calculateAssessment(input);assert.ok(r.feasibilityScore>=0&&r.feasibilityScore<=100);assert.equal(r.factorScores.length,5);});
test("does not estimate payback for a loss-making business",()=>{const r=calculateAssessment({...input,monthlyRevenue:1000});assert.equal(r.paybackMonths,null);});
