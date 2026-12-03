import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { mapMemberResponse, MEMBER_COLUMNS } from "@/lib/data";
import { isUuid, parseTeamMemberPatch } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Team member id is not valid.");

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseTeamMemberPatch(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const patch = parsed.value;

  const update: Record<string, unknown> = {};
  if (patch.fullName !== undefined) update.full_name = patch.fullName;
  if (patch.roleTitle !== undefined) update.role_title = patch.roleTitle;
  if (patch.monthlyRate !== undefined) update.monthly_rate = patch.monthlyRate;
  if (patch.allocationPercent !== undefined) {
    update.allocation_percent = patch.allocationPercent;
  }

  const { data, error } = await auth.supabase
    .from("budget_team_members")
    .update(update)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select(MEMBER_COLUMNS)
    .maybeSingle();

  if (error) return internalError("members:update", error);
  if (!data) return jsonError("Team member not found.", 404);
  return NextResponse.json({ member: mapMemberResponse(data) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Team member id is not valid.");

  const { data, error } = await auth.supabase
    .from("budget_team_members")
    .delete()
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error) return internalError("members:delete", error);
  if (!data) return jsonError("Team member not found.", 404);
  return NextResponse.json({ ok: true, id: data.id });
}
