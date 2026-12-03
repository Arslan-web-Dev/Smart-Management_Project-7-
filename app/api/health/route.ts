import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    application: "SmartManage",
    timestamp: new Date().toISOString(),
    supabase: isSupabaseConfigured() ? "configured" : "not_configured",
    ai: process.env.GEMINI_API_KEY ? "gemini_configured" : "rule_based_fallback",
    persistence: "supabase_authenticated_rls",
  });
}
