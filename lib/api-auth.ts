import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ValidationResult } from "@/lib/validation";

export type ApiSupabase = Awaited<ReturnType<typeof createClient>>;
export type AuthContext = { supabase: ApiSupabase; userId: string };
export type AuthFailure = { response: NextResponse };

export async function requireUser(): Promise<AuthContext | AuthFailure> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return {
        response: NextResponse.json(
          { error: "Authentication required." },
          { status: 401 },
        ),
      };
    }
    return { supabase, userId: data.user.id };
  } catch {
    return {
      response: NextResponse.json(
        { error: "Supabase is not configured on the server." },
        { status: 503 },
      ),
    };
  }
}

export function isAuthFailure(value: AuthContext | AuthFailure): value is AuthFailure {
  return "response" in value;
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJsonBody(
  request: Request,
): Promise<ValidationResult<unknown>> {
  try {
    const body: unknown = await request.json();
    return { ok: true, value: body };
  } catch {
    return { ok: false, error: "Request body must contain valid JSON." };
  }
}

export function internalError(context: string, error: unknown) {
  console.error(`[api:${context}]`, error);
  return NextResponse.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}

export async function projectBelongsToUser(
  supabase: ApiSupabase,
  userId: string,
  projectId: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const { data, error } = await supabase
    .from("budget_projects")
    .select("id")
    .eq("id", projectId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) {
    console.error("[api:project-ownership]", error);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "The request could not be completed. Please try again." },
        { status: 500 },
      ),
    };
  }
  if (!data) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Project not found." }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assigneeBelongsToProject(
  supabase: ApiSupabase,
  userId: string,
  projectId: string,
  assigneeId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("budget_team_members")
    .select("id")
    .eq("id", assigneeId)
    .eq("project_id", projectId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
