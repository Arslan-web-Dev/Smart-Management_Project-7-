import type { Metadata } from "next";
import { BudgetWorkspace } from "@/components/budget/budget-workspace";

export const metadata: Metadata = { title: "Budget Maker | SmartManage" };

export default function BudgetPage() {
  return <BudgetWorkspace />;
}
