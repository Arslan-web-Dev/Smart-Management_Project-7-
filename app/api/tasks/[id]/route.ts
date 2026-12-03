import { NextResponse } from "next/server";
import {
  assigneeBelongsToProject,
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapTaskResponse, TASK_COLUMNS } from "@/lib/data";
import { isUuid, parseTaskPatch } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Task id is not valid.");

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseTaskPatch(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const patch = parsed.value;

  const { data: existing, error: lookupError } = await auth.supabase
    .from("budget_tasks")
    .select("id, project_id")
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .maybeSingle();

  if (lookupError) return internalError("tasks:lookup", lookupError);
  if (!existing) return jsonError("Task not found.", 404);

  if (patch.assigneeId) {
    try {
      const allowed = await assigneeBelongsToProject(
        auth.supabase,
        auth.userId,
        existing.project_id as string,
        patch.assigneeId,
      );
      if (!allowed) return jsonError("Assignee does not belong to this project.");
    } catch (error) {
      return internalError("tasks:assignee", error);
    }
  }

  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.assigneeId !== undefined) update.assignee_id = patch.assigneeId;
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.estimatedHours !== undefined) {
    update.estimated_hours = patch.estimatedHours;
  }
  if (patch.hourlyRate !== undefined) update.hourly_rate = patch.hourlyRate;
  if (patch.dueDate !== undefined) update.due_date = patch.dueDate;

  const { data, error } = await auth.supabase
    .from("budget_tasks")
    .update(update)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select(TASK_COLUMNS)
    .maybeSingle();

  if (error) return internalError("tasks:update", error);
  if (!data) return jsonError("Task not found.", 404);
  return NextResponse.json({ task: mapTaskResponse(data) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Task id is not valid.");

  const { data, error } = await auth.supabase
    .from("budget_tasks")
    .delete()
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error) return internalError("tasks:delete", error);
  if (!data) return jsonError("Task not found.", 404);
  return NextResponse.json({ ok: true, id: data.id });
}
