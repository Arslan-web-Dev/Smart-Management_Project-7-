import {NextResponse} from "next/server";
export async function GET(){return NextResponse.json({status:"ok",application:"BizPlan AI",ai:process.env.GEMINI_API_KEY?"gemini-configured":"rule-based-fallback",persistence:process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY?"supabase-configured":"browser-local-demo"});}
