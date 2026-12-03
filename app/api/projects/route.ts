import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapProject, PROJECT_SELECT, type ProjectRow } from "@/lib/data";
import { parseProjectInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const { data, error } = await auth.supabase
    .from("budget_projects")
    .select(PROJECT_SELECT)
    .eq("owner_id", auth.userId)
    .order("updated_at", { ascending: false });

  if (error) return internalError("projects:list", error);
  const projects = (data ?? []).map((row: unknown) =>
    mapProject(row as ProjectRow),
  );
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseProjectInput(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const { data, error } = await auth.supabase
    .from("budget_projects")
    .insert({
      owner_id: auth.userId,
      name: input.name,
      client_name: input.clientName,
      status: input.status,
      approved_budget: input.approvedBudget,
      start_date: input.startDate,
      end_date: input.endDate,
    })
    .select(PROJECT_SELECT)
    .single();

  if (error) return internalError("projects:create", error);
  return NextResponse.json(
    { project: mapProject(data as unknown as ProjectRow) },
    { status: 201 },
  );
}
