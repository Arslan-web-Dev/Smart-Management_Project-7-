import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapProject, PROJECT_SELECT, type ProjectRow } from "@/lib/data";
import { isUuid, parseProjectPatch } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Project id is not valid.");

  const { data, error } = await auth.supabase
    .from("budget_projects")
    .select(PROJECT_SELECT)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .maybeSingle();

  if (error) return internalError("projects:get", error);
  if (!data) return jsonError("Project not found.", 404);
  return NextResponse.json({
    project: mapProject(data as unknown as ProjectRow),
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Project id is not valid.");

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseProjectPatch(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const patch = parsed.value;

  if (patch.startDate !== undefined || patch.endDate !== undefined) {
    const { data: existing, error: lookupError } = await auth.supabase
      .from("budget_projects")
      .select("start_date, end_date")
      .eq("id", id)
      .eq("owner_id", auth.userId)
      .maybeSingle();

    if (lookupError) return internalError("projects:lookup", lookupError);
    if (!existing) return jsonError("Project not found.", 404);

    const nextStart =
      patch.startDate !== undefined ? patch.startDate : existing.start_date;
    const nextEnd =
      patch.endDate !== undefined ? patch.endDate : existing.end_date;
    if (nextStart && nextEnd && nextEnd < nextStart) {
      return jsonError("End date cannot be before the start date.");
    }
  }

  const update: Record<string, unknown> = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.clientName !== undefined) update.client_name = patch.clientName;
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.approvedBudget !== undefined) {
    update.approved_budget = patch.approvedBudget;
  }
  if (patch.startDate !== undefined) update.start_date = patch.startDate;
  if (patch.endDate !== undefined) update.end_date = patch.endDate;

  const { data, error } = await auth.supabase
    .from("budget_projects")
    .update(update)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select(PROJECT_SELECT)
    .maybeSingle();

  if (error) return internalError("projects:update", error);
  if (!data) return jsonError("Project not found.", 404);
  return NextResponse.json({
    project: mapProject(data as unknown as ProjectRow),
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Project id is not valid.");

  const { data, error } = await auth.supabase
    .from("budget_projects")
    .delete()
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error) return internalError("projects:delete", error);
  if (!data) return jsonError("Project not found.", 404);
  return NextResponse.json({ ok: true, id: data.id });
}
