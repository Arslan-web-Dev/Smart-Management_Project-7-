import { NextResponse } from "next/server";
import {
  isAuthFailure,
  jsonError,
  readJsonBody,
  requireUser,
} from "@/lib/api-auth";
import { rateLimit } from "@/lib/rate-limit";
import { parseAiRequest, type AiRequestInput } from "@/lib/validation";

const DISCLAIMER =
  "General planning guidance only. Verify all assumptions independently; this is not financial advice or a validated prediction model.";

function fallback(data: AiRequestInput) {
  const profit = data.monthlyProfit ?? 0;
  const rent = data.rent ?? 0;
  const revenue = data.monthlyRevenue ?? 0;
  const recommendations: string[] = [];

  recommendations.push(
    profit <= 0
      ? "Your estimate shows no monthly surplus. Review fixed costs and validate a realistic sales target before committing capital."
      : "Your estimate shows a positive monthly surplus. Confirm demand with real customers before scaling.",
  );
  if (revenue > 0 && rent / revenue > 0.15) {
    recommendations.push(
      "Rent is high relative to expected sales. Compare locations and negotiate lease terms.",
    );
  }
  if ((data.competition ?? 0) >= 60) {
    recommendations.push(
      "Competition is assumed to be intense. Define a clear local differentiator and monitor competitor pricing.",
    );
  }
  if ((data.risk ?? 0) >= 60) {
    recommendations.push(
      "Your risk assumption is high. Prepare a mitigation plan and a cash reserve before launch.",
    );
  }
  recommendations.push(
    "Maintain a cash reserve for at least two to three months of essential operating costs.",
    "Track actual sales, inventory, expenses and customer feedback monthly.",
  );

  return {
    recommendations: recommendations.slice(0, 5),
    provider: "rule-based-fallback" as const,
    disclaimer: DISCLAIMER,
  };
}

function extractJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (isAuthFailure(auth)) return auth.response;

  const limit = rateLimit(`ai:${auth.userId}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many AI recommendation requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonError(raw.error);
  const parsed = parseAiRequest(raw.value);
  if (!parsed.ok) return jsonError(parsed.error);
  const input = parsed.value;

  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json(fallback(input));

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = [
    "You are a cautious small-business planning assistant.",
    "Use only the supplied facts. Do not invent market data, competitors, or promise success.",
    "Return JSON with this shape: {\"recommendations\": [\"...\", \"...\", \"...\", \"...\"]}.",
    "Each recommendation must be concise, practical and specific to the supplied estimates.",
    "Supplied assessment data:",
    JSON.stringify(input),
  ].join("\n");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 600,
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (!response.ok) {
      if (response.status === 429) {
        return NextResponse.json({
          ...fallback(input),
          disclaimer: `${DISCLAIMER} The AI service is rate limited, so deterministic guidance is shown.`,
        });
      }
      return NextResponse.json(fallback(input));
    }

    const payload: unknown = await response.json();
    const candidate = payload as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = candidate.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== "string") return NextResponse.json(fallback(input));

    const result = extractJson(text) as { recommendations?: unknown } | null;
    const recommendations = Array.isArray(result?.recommendations)
      ? result.recommendations
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 6)
      : [];

    if (recommendations.length === 0) return NextResponse.json(fallback(input));
    return NextResponse.json({
      recommendations,
      provider: "gemini",
      disclaimer: `${DISCLAIMER} These suggestions are AI-generated.`,
    });
  } catch {
    return NextResponse.json({
      ...fallback(input),
      disclaimer: `${DISCLAIMER} The AI service was unavailable, so deterministic guidance is shown.`,
    });
  }
}
