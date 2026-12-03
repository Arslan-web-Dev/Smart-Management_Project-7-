import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  requireUser,
} from "@/lib/api-auth";
import {
  ASSESSMENT_COLUMNS,
  mapAssessment,
  type AssessmentRow,
} from "@/lib/data";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Assessment id is not valid.");

  const { data, error } = await auth.supabase
    .from("assessments")
    .select(ASSESSMENT_COLUMNS)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .maybeSingle();

  if (error) return internalError("assessments:get", error);
  if (!data) return jsonError("Assessment not found.", 404);
  return NextResponse.json({
    assessment: mapAssessment(data as AssessmentRow),
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Assessment id is not valid.");

  const { data, error } = await auth.supabase
    .from("assessments")
    .delete()
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error) return internalError("assessments:delete", error);
  if (!data) return jsonError("Assessment not found.", 404);
  return NextResponse.json({ ok: true, id: data.id });
}
