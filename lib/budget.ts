export type TeamMember = { id: string; name: string; role: string; monthlyRate: number; allocationPercent: number };
export type BudgetTask = { id: string; title: string; assigneeId: string; status: "Todo" | "In progress" | "Done"; estimatedHours: number; hourlyRate: number; dueDate: string };
export type BudgetExpense = { id: string; title: string; category: string; amount: number; date: string; recurring: boolean };
export type BudgetProject = { id: string; name: string; client: string; status: "Planning" | "Active" | "On hold" | "Completed"; budget: number; startDate: string; endDate: string; members: TeamMember[]; tasks: BudgetTask[]; expenses: BudgetExpense[] };
export type BudgetSummary = { allocated: number; actual: number; remaining: number; utilization: number; teamCost: number; taskEstimate: number; expenseTotal: number; forecast: number };
export const currency = (amount: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(Number.isFinite(amount) ? amount : 0);
export function summarizeBudget(project: BudgetProject): BudgetSummary {
  const teamCost = project.members.reduce((sum, member) => sum + member.monthlyRate * (member.allocationPercent / 100), 0);
  const taskEstimate = project.tasks.reduce((sum, task) => sum + task.estimatedHours * task.hourlyRate, 0);
  const expenseTotal = project.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const actual = expenseTotal;
  const allocated = project.budget;
  const remaining = allocated - actual;
  return { allocated, actual, remaining, utilization: allocated > 0 ? Math.min(100, actual / allocated * 100) : 0, teamCost, taskEstimate, expenseTotal, forecast: actual + teamCost };
}
export function makeId() { return globalThis.crypto?.randomUUID?.() ?? `item-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
export const demoProjects: BudgetProject[] = [
 { id:"p-001", name:"SMB E-commerce Launch", client:"Northstar Retail", status:"Active", budget:1250000, startDate:"2026-11-01", endDate:"2027-02-28",
   members:[{id:"m1",name:"Ayesha Khan",role:"Project Manager",monthlyRate:120000,allocationPercent:40},{id:"m2",name:"Ali Raza",role:"Full-stack Developer",monthlyRate:150000,allocationPercent:100},{id:"m3",name:"Sara Ahmed",role:"UI/UX Designer",monthlyRate:95000,allocationPercent:60},{id:"m4",name:"Usman Tariq",role:"QA Engineer",monthlyRate:85000,allocationPercent:50}],
   tasks:[{id:"t1",title:"Requirements & scope",assigneeId:"m1",status:"Done",estimatedHours:24,hourlyRate:1500,dueDate:"2026-11-12"},{id:"t2",title:"Storefront UI",assigneeId:"m3",status:"In progress",estimatedHours:48,hourlyRate:1200,dueDate:"2026-12-12"},{id:"t3",title:"Checkout and order API",assigneeId:"m2",status:"Todo",estimatedHours:64,hourlyRate:1800,dueDate:"2026-12-20"}],
   expenses:[{id:"e1",title:"Cloud hosting",category:"Software & Cloud",amount:28000,date:"2026-11-05",recurring:true},{id:"e2",title:"Design software",category:"Software & Cloud",amount:12000,date:"2026-11-08",recurring:true},{id:"e3",title:"Domain and SSL",category:"Infrastructure",amount:9500,date:"2026-11-10",recurring:false},{id:"e4",title:"Team equipment",category:"Equipment",amount:68000,date:"2026-11-14",recurring:false}] },
 { id:"p-002", name:"Retail POS Upgrade", client:"City Mart", status:"Planning", budget:680000, startDate:"2026-12-10", endDate:"2027-03-15", members:[], tasks:[], expenses:[] }
];
