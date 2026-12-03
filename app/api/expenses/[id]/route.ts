import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { EXPENSE_COLUMNS, mapExpenseResponse } from "@/lib/data";
import { isUuid, parseExpensePatch } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Expense id is not valid.");

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseExpensePatch(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const patch = parsed.value;

  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.amount !== undefined) update.amount = patch.amount;
  if (patch.expenseDate !== undefined) update.expense_date = patch.expenseDate;
  if (patch.isRecurring !== undefined) update.is_recurring = patch.isRecurring;
  if (patch.notes !== undefined) update.notes = patch.notes;

  const { data, error } = await auth.supabase
    .from("budget_expenses")
    .update(update)
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select(EXPENSE_COLUMNS)
    .maybeSingle();

  if (error) return internalError("expenses:update", error);
  if (!data) return jsonError("Expense not found.", 404);
  return NextResponse.json({ expense: mapExpenseResponse(data) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Expense id is not valid.");

  const { data, error } = await auth.supabase
    .from("budget_expenses")
    .delete()
    .eq("id", id)
    .eq("owner_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error) return internalError("expenses:delete", error);
  if (!data) return jsonError("Expense not found.", 404);
  return NextResponse.json({ ok: true, id: data.id });
}
