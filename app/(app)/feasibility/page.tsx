import type { Metadata } from "next";
import { FeasibilityWorkspace } from "@/components/feasibility/feasibility-workspace";

export const metadata: Metadata = { title: "Feasibility Advisor | SmartManage" };

export default function FeasibilityPage() {
  return <FeasibilityWorkspace />;
}
