import {NextRequest,NextResponse} from "next/server";
import {calculateAssessment,type BusinessInput} from "@/lib/calculations";
export async function POST(req:NextRequest){
 try{
  const body=await req.json() as BusinessInput;
  if(!body||typeof body.businessName!=="string"||typeof body.city!=="string"||!body.businessName.trim()||!body.city.trim())return NextResponse.json({error:"Business name and city are required."},{status:400});
  const numbers=["investment","shopDeposit","renovation","equipment","initialStock","registration","rent","salaries","utilities","inventory","marketing","otherExpenses","monthlyRevenue","demand","competition","risk"] as const;
  if(numbers.some(k=>typeof body[k]!=="number"||!Number.isFinite(body[k])||body[k]<0)||[body.demand,body.competition,body.risk].some(x=>x>100))return NextResponse.json({error:"Financial values must be non-negative; market values must be between 0 and 100."},{status:400});
  return NextResponse.json({assessment:calculateAssessment(body),mode:"calculated"});
 }catch{return NextResponse.json({error:"Invalid request body."},{status:400})}
}
