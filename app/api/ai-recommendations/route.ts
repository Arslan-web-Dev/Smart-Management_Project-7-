import {NextRequest,NextResponse} from "next/server";
function fallback(data:Record<string,unknown>){
 const profit=Number(data.monthlyProfit??0),rent=Number(data.rent??0),revenue=Number(data.monthlyRevenue??0);
 const recommendations=[profit<=0?"Your estimate shows no monthly surplus. Review costs and validate a realistic sales target.":"Your estimate shows a positive monthly surplus. Validate demand with real customers before scaling."];
 if(revenue>0&&rent/revenue>.15)recommendations.push("Rent is high relative to expected sales. Compare locations and negotiate lease terms.");
 recommendations.push("Maintain a cash reserve for at least two to three months of essential operating costs.","Track actual sales, inventory, expenses and customer feedback monthly.");
 return {recommendations,provider:"rule-based-fallback",disclaimer:"General planning guidance only. Verify all assumptions independently."};
}
export async function POST(req:NextRequest){
 try{
  const body=await req.json() as Record<string,unknown>,key=process.env.GEMINI_API_KEY;
  if(!body||typeof body!=="object")return NextResponse.json({error:"Invalid input."},{status:400});
  if(!key)return NextResponse.json(fallback(body));
  const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";
  const prompt="You are a cautious small-business planning assistant. Use only supplied facts. Do not invent market data or promise success. Return JSON with 4 concise practical recommendations. Data: "+JSON.stringify(body);
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent?key="+key,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:.2}}),cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!response.ok)return NextResponse.json(fallback(body));
  const data=await response.json(),text=data?.candidates?.[0]?.content?.parts?.[0]?.text,parsed=JSON.parse(text);
  if(!Array.isArray(parsed.recommendations))return NextResponse.json(fallback(body));
  return NextResponse.json({recommendations:parsed.recommendations.filter((x:unknown)=>typeof x==="string").slice(0,6),provider:"gemini",disclaimer:"AI-generated suggestions. Verify all estimates independently."});
 }catch{return NextResponse.json({recommendations:["Review cost and revenue estimates.","Validate demand with customers.","Keep a contingency reserve."],provider:"rule-based-fallback",disclaimer:"AI service unavailable; fallback guidance shown."})}
}
