import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  projectBelongsToUser,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapMemberResponse, MEMBER_COLUMNS } from "@/lib/data";
import { isUuid, parseTeamMemberInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const projectId = new URL(request.url).searchParams.get("projectId");
  if (projectId !== null && !isUuid(projectId)) {
    return jsonError("Project id is not valid.");
  }

  let query = auth.supabase
    .from("budget_team_members")
    .select(MEMBER_COLUMNS)
    .eq("owner_id", auth.userId)
    .order("created_at", { ascending: true });
  if (projectId) query = query.eq("project_id", projectId);

  const { data, error } = await query;
  if (error) return internalError("members:list", error);
  return NextResponse.json({
    members: (data ?? []).map((row: unknown) => mapMemberResponse(row)),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseTeamMemberInput(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const ownership = await projectBelongsToUser(
    auth.supabase,
    auth.userId,
    input.projectId,
  );
  if (!ownership.ok) return ownership.response;

  const { data, error } = await auth.supabase
    .from("budget_team_members")
    .insert({
      project_id: input.projectId,
      owner_id: auth.userId,
      full_name: input.fullName,
      role_title: input.roleTitle,
      monthly_rate: input.monthlyRate,
      allocation_percent: input.allocationPercent,
    })
    .select(MEMBER_COLUMNS)
    .single();

  if (error) return internalError("members:create", error);
  return NextResponse.json(
    { member: mapMemberResponse(data) },
    { status: 201 },
  );
}
