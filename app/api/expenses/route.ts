import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  projectBelongsToUser,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { EXPENSE_COLUMNS, mapExpenseResponse } from "@/lib/data";
import { isUuid, parseExpenseInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const projectId = new URL(request.url).searchParams.get("projectId");
  if (projectId !== null && !isUuid(projectId)) {
    return jsonError("Project id is not valid.");
  }

  let query = auth.supabase
    .from("budget_expenses")
    .select(EXPENSE_COLUMNS)
    .eq("owner_id", auth.userId)
    .order("expense_date", { ascending: false });
  if (projectId) query = query.eq("project_id", projectId);

  const { data, error } = await query;
  if (error) return internalError("expenses:list", error);
  return NextResponse.json({
    expenses: (data ?? []).map((row: unknown) => mapExpenseResponse(row)),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseExpenseInput(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const ownership = await projectBelongsToUser(
    auth.supabase,
    auth.userId,
    input.projectId,
  );
  if (!ownership.ok) return ownership.response;

  const { data, error } = await auth.supabase
    .from("budget_expenses")
    .insert({
      project_id: input.projectId,
      owner_id: auth.userId,
      title: input.title,
      category: input.category,
      amount: input.amount,
      expense_date: input.expenseDate,
      is_recurring: input.isRecurring,
      notes: input.notes,
    })
    .select(EXPENSE_COLUMNS)
    .single();

  if (error) return internalError("expenses:create", error);
  return NextResponse.json(
    { expense: mapExpenseResponse(data) },
    { status: 201 },
  );
}
