import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  requireUser,
} from "@/lib/api-auth";
import {
  ASSESSMENT_COLUMNS,
  mapAssessment,
  mapProject,
  PROJECT_SELECT,
  type AssessmentRow,
  type ProjectRow,
} from "@/lib/data";
import { buildDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const [projectsResult, assessmentsResult] = await Promise.all([
    auth.supabase
      .from("budget_projects")
      .select(PROJECT_SELECT)
      .eq("owner_id", auth.userId)
      .order("updated_at", { ascending: false }),
    auth.supabase
      .from("assessments")
      .select(ASSESSMENT_COLUMNS)
      .eq("owner_id", auth.userId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (projectsResult.error) {
    return internalError("dashboard:projects", projectsResult.error);
  }
  if (assessmentsResult.error) {
    return internalError("dashboard:assessments", assessmentsResult.error);
  }

  const projects = (projectsResult.data ?? []).map((row: unknown) =>
    mapProject(row as ProjectRow),
  );
  const assessments = (assessmentsResult.data ?? []).map((row: unknown) =>
    mapAssessment(row as AssessmentRow),
  );

  return NextResponse.json({ dashboard: buildDashboard(projects, assessments) });
}
