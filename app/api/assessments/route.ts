import { NextResponse } from "next/server";
import {
  internalError,
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { calculateAssessment } from "@/lib/calculations";
import {
  ASSESSMENT_COLUMNS,
  mapAssessment,
  type AssessmentRow,
} from "@/lib/data";
import { parseAssessmentInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const { data, error } = await auth.supabase
    .from("assessments")
    .select(ASSESSMENT_COLUMNS)
    .eq("owner_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return internalError("assessments:list", error);
  return NextResponse.json({
    assessments: (data ?? []).map((row: unknown) =>
      mapAssessment(row as AssessmentRow),
    ),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseAssessmentInput(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const result = calculateAssessment(input);
  const { data, error } = await auth.supabase
    .from("assessments")
    .insert({
      owner_id: auth.userId,
      business_name: input.businessName,
      category: input.category,
      city: input.city,
      input_data: input,
      result_data: result,
    })
    .select("id, created_at")
    .single();

  if (error) return internalError("assessments:create", error);
  return NextResponse.json(
    {
      assessment: {
        ...result,
        id: data.id,
        createdAt: data.created_at,
      },
    },
    { status: 201 },
  );
}
