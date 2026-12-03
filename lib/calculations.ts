export type BusinessInput = {
  businessName: string; category: string; city: string;
  investment: number; shopDeposit: number; renovation: number; equipment: number; initialStock: number; registration: number;
  rent: number; salaries: number; utilities: number; inventory: number; marketing: number; otherExpenses: number; monthlyRevenue: number;
  demand: number; competition: number; risk: number;
};
export type AssessmentResult = {
  id: string; createdAt: string; input: BusinessInput; startupCost: number; monthlyExpenses: number;
  monthlyProfit: number; annualProfit: number; profitMargin: number; roi: number; paybackMonths: number | null;
  feasibilityScore: number; classification: string;
  factorScores: {name:string;score:number;weight:number}[]; recommendations: string[]; assumptions: string[];
};
const n=(v:number)=>Number.isFinite(v)?Math.max(0,v):0;
const clamp=(v:number)=>Math.min(100,Math.max(0,v));
export const newId=()=>globalThis.crypto?.randomUUID?.()??`as-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function calculateAssessment(input:BusinessInput):AssessmentResult {
  const startupCost=n(input.shopDeposit)+n(input.renovation)+n(input.equipment)+n(input.initialStock)+n(input.registration);
  const monthlyExpenses=n(input.rent)+n(input.salaries)+n(input.utilities)+n(input.inventory)+n(input.marketing)+n(input.otherExpenses);
  const revenue=n(input.monthlyRevenue), monthlyProfit=revenue-monthlyExpenses, annualProfit=monthlyProfit*12;
  const profitMargin=revenue>0?monthlyProfit/revenue*100:0, roi=startupCost>0?annualProfit/startupCost*100:0;
  const paybackMonths=monthlyProfit>0&&startupCost>0?startupCost/monthlyProfit:null;
  const factors=[
    {name:"Investment readiness",score:startupCost>0?clamp(n(input.investment)/startupCost*100):0,weight:25},
    {name:"Market demand",score:clamp(n(input.demand)),weight:25},
    {name:"Profitability",score:clamp(50+profitMargin*1.5),weight:20},
    {name:"Competition",score:100-clamp(n(input.competition)),weight:15},
    {name:"Risk profile",score:100-clamp(n(input.risk)),weight:15}
  ];
  const feasibilityScore=Math.round(factors.reduce((s,f)=>s+f.score*f.weight/100,0));
  const classification=feasibilityScore>=80?"Highly Feasible":feasibilityScore>=60?"Moderately Feasible":feasibilityScore>=40?"High Risk":"Not Recommended";
  const recommendations:string[]=[];
  if(monthlyProfit<=0) recommendations.push("Your current estimate shows no monthly surplus. Reduce fixed costs or validate a higher realistic sales target.");
  else recommendations.push("Your estimate shows a positive monthly surplus. Validate the sales assumptions with real customers before investing.");
  if(startupCost>n(input.investment)) recommendations.push("Your planned startup costs exceed available investment. Secure additional funds or reduce the initial setup scope.");
  if(revenue>0&&n(input.rent)/revenue>0.15) recommendations.push("Rent exceeds 15% of expected revenue. Compare locations and negotiate lease terms.");
  if(n(input.risk)>=60) recommendations.push("Your risk assumption is high. Prepare a mitigation plan and a cash reserve before launch.");
  recommendations.push("Keep at least two to three months of essential operating expenses as a contingency reserve.");
  recommendations.push("Update this assessment monthly using actual sales, rent, inventory and customer-demand data.");
  return {id:newId(),createdAt:new Date().toISOString(),input,startupCost,monthlyExpenses,monthlyProfit,annualProfit,profitMargin,roi,paybackMonths,feasibilityScore,classification,factorScores:factors,recommendations,assumptions:["Demand, competition and risk are manually entered planning assumptions.","Financial estimates depend on the accuracy of the information supplied.","The weighted feasibility score is not a probability or a validated ML prediction.","No live market, rental or competitor data feed is connected."]};
}
