import { NextResponse } from "next/server";
import {
  assigneeBelongsToProject,
  internalError,
  isAuthFailure,
  jsonError,
  projectBelongsToUser,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapTaskResponse, TASK_COLUMNS } from "@/lib/data";
import { isUuid, parseTaskInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const projectId = new URL(request.url).searchParams.get("projectId");
  if (projectId !== null && !isUuid(projectId)) {
    return jsonError("Project id is not valid.");
  }

  let query = auth.supabase
    .from("budget_tasks")
    .select(TASK_COLUMNS)
    .eq("owner_id", auth.userId)
    .order("created_at", { ascending: true });
  if (projectId) query = query.eq("project_id", projectId);

  const { data, error } = await query;
  if (error) return internalError("tasks:list", error);
  return NextResponse.json({
    tasks: (data ?? []).map((row: unknown) => mapTaskResponse(row)),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseTaskInput(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const ownership = await projectBelongsToUser(
    auth.supabase,
    auth.userId,
    input.projectId,
  );
  if (!ownership.ok) return ownership.response;

  if (input.assigneeId) {
    try {
      const allowed = await assigneeBelongsToProject(
        auth.supabase,
        auth.userId,
        input.projectId,
        input.assigneeId,
      );
      if (!allowed) return jsonError("Assignee does not belong to this project.");
    } catch (error) {
      return internalError("tasks:assignee", error);
    }
  }

  const { data, error } = await auth.supabase
    .from("budget_tasks")
    .insert({
      project_id: input.projectId,
      owner_id: auth.userId,
      title: input.title,
      description: input.description,
      assignee_id: input.assigneeId,
      status: input.status,
      estimated_hours: input.estimatedHours,
      hourly_rate: input.hourlyRate,
      due_date: input.dueDate,
    })
    .select(TASK_COLUMNS)
    .single();

  if (error) return internalError("tasks:create", error);
  return NextResponse.json({ task: mapTaskResponse(data) }, { status: 201 });
}
