"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {calculateAssessment,type AssessmentResult,type BusinessInput} from "@/lib/calculations";
const initial:BusinessInput={businessName:"",category:"Grocery / General Store",city:"",investment:500000,shopDeposit:80000,renovation:40000,equipment:60000,initialStock:120000,registration:10000,rent:25000,salaries:35000,utilities:8000,inventory:90000,marketing:5000,otherExpenses:5000,monthlyRevenue:220000,demand:70,competition:45,risk:35};
const money=(v:number)=>new Intl.NumberFormat("en-PK",{maximumFractionDigits:0}).format(Math.round(v));
type NumericKey=Exclude<keyof BusinessInput,"businessName"|"category"|"city">;
const groups:{title:string;fields:{label:string;key:NumericKey}[]}[]=[
{title:"Startup budget (PKR)",fields:[{label:"Available investment",key:"investment"},{label:"Shop deposit / advance",key:"shopDeposit"},{label:"Renovation / setup",key:"renovation"},{label:"Equipment / furniture",key:"equipment"},{label:"Initial stock",key:"initialStock"},{label:"Registration / licenses",key:"registration"}]},
{title:"Monthly operating budget (PKR)",fields:[{label:"Shop rent",key:"rent"},{label:"Staff salaries",key:"salaries"},{label:"Utilities",key:"utilities"},{label:"Inventory replenishment",key:"inventory"},{label:"Marketing",key:"marketing"},{label:"Other expenses",key:"otherExpenses"},{label:"Expected monthly revenue",key:"monthlyRevenue"}]}
];
export default function Home(){
 const [form,setForm]=useState<BusinessInput>(initial),[result,setResult]=useState<AssessmentResult|null>(null),[history,setHistory]=useState<AssessmentResult[]>([]),[ai,setAi]=useState<string[]>([]),[aiBusy,setAiBusy]=useState(false);
 // Hydrate the browser-only history store after mount.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{try{setHistory(JSON.parse(localStorage.getItem("bizplan-history")||"[]"))}catch{setHistory([])}},[]);
 function update<K extends keyof BusinessInput>(key:K,value:BusinessInput[K]){setForm(p=>({...p,[key]:value}));}
 function analyze(e:React.FormEvent){e.preventDefault();const r=calculateAssessment(form);setResult(r);setAi([]);const next=[r,...history.filter(x=>x.id!==r.id)].slice(0,12);setHistory(next);localStorage.setItem("bizplan-history",JSON.stringify(next));}
 function openHistory(item:AssessmentResult){setResult(item);setForm(item.input);setAi([]);window.scrollTo({top:0,behavior:"smooth"});}
 async function getAi(){if(!result)return;setAiBusy(true);try{const response=await fetch("/api/ai-recommendations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...result.input,monthlyProfit:result.monthlyProfit})});const data=await response.json();setAi(Array.isArray(data.recommendations)?data.recommendations:result.recommendations);}catch{setAi(result.recommendations)}finally{setAiBusy(false)}}
 function clearHistory(){setHistory([]);localStorage.removeItem("bizplan-history");}
 return <main className="shell">
  <header className="topbar"><Link href="/" className="brand"><div className="mark">SM</div><div><h1>SmartManage</h1><p>FEASIBILITY ADVISOR</p></div></Link><nav className="app-nav"><Link href="/">Overview</Link><Link className="active" href="/feasibility">Feasibility</Link><Link href="/budget">Budget maker</Link></nav><button className="btn secondary no-print" onClick={()=>window.print()}>Print report</button></header>
  <section className="hero"><div className="eyebrow">Smart Management Project</div><h2>Plan smarter. Invest with clarity.</h2><p>Estimate startup costs, monthly profitability and a transparent feasibility score before committing your business capital. All figures are planning estimates based on your inputs.</p></section>
  <div className="grid">
   <form className="card" onSubmit={analyze}><h3>Business assessment</h3><p className="hint">Enter your business details and realistic budget assumptions.</p>
    <div className="section-title">Business profile</div><div className="fields">
     <div className="field"><label>Business name</label><input required maxLength={100} value={form.businessName} onChange={e=>update("businessName",e.target.value)} placeholder="e.g. Arslan General Store"/></div>
     <div className="field"><label>Business category</label><select value={form.category} onChange={e=>update("category",e.target.value)}>{["Grocery / General Store","Restaurant / Cafe","Pharmacy / Medical Store","Clothing / Footwear","Mobile / Accessories","Other"].map(x=><option key={x}>{x}</option>)}</select></div>
     <div className="field"><label>City / locality</label><input required maxLength={80} value={form.city} onChange={e=>update("city",e.target.value)} placeholder="e.g. Vehari"/></div>
    </div>
    {groups.map(g=><section key={g.title}><div className="section-title">{g.title}</div><div className="fields">{g.fields.map(f=><div className="field" key={f.key}><label>{f.label}</label><input type="number" min="0" step="100" value={form[f.key]} onChange={e=>update(f.key,Number(e.target.value))}/></div>)}</div></section>)}
    <div className="section-title">Market assumptions (0–100)</div><p className="hint">These are your estimates, not live market measurements.</p>
    <div className="fields">{([{key:"demand",label:"Expected demand"},{key:"competition",label:"Competition intensity"},{key:"risk",label:"Business risk"}] as const).map(x=><div className="field" key={x.key}><label>{x.label}</label><div className="range"><input type="range" min="0" max="100" value={form[x.key]} onChange={e=>update(x.key,Number(e.target.value))}/><b>{form[x.key]}</b></div></div>)}</div>
    <div className="submit-row"><button className="btn primary" type="submit">Analyze business</button><button className="btn secondary" type="button" onClick={()=>{setForm(initial);setResult(null);setAi([])}}>Reset form</button></div>
   </form>
   <aside>
    {result?<><section className="card"><h3>Feasibility overview</h3><p className="hint">{result.input.businessName} · {result.input.city}</p><div className="scorebox"><div className="score">{result.feasibilityScore}</div><div><strong>{result.classification}</strong><p>Provisional weighted score out of 100. It is not a probability of business success.</p></div></div>
      <div className="metrics"><Metric label="Startup cost" value={money(result.startupCost)} sub="One-time setup (PKR)"/><Metric label="Monthly expenses" value={money(result.monthlyExpenses)} sub="Operating cost (PKR)"/><Metric label="Monthly profit" value={money(result.monthlyProfit)} sub="Revenue minus expenses" good={result.monthlyProfit>=0}/><Metric label="Annual ROI" value={result.roi.toFixed(1)+"%"} sub="Annual profit / startup cost"/><Metric label="Profit margin" value={result.profitMargin.toFixed(1)+"%"} sub="Monthly profit / revenue"/><Metric label="Payback period" value={result.paybackMonths?result.paybackMonths.toFixed(1)+" mo":"N/A"} sub="Only when monthly profit is positive"/></div>
      <div className="section-title">Score breakdown</div>{result.factorScores.map(f=><div className="factor" key={f.name}><div className="factor-head"><span>{f.name} · {f.weight}%</span><b>{f.score.toFixed(0)}/100</b></div><div className="bar"><i style={{width:f.score+"%"}}/></div></div>)}
    </section>
    <section className="card"><h3>Recommendations</h3><p className="hint">Planning guidance based on your assessment.</p><ul className="list">{(ai.length?ai:result.recommendations).map((x,i)=><li key={i}>{x}</li>)}</ul><button className="btn secondary no-print" onClick={getAi} disabled={aiBusy}>{aiBusy?"Generating…":"Generate AI recommendations"}</button><p className="foot">AI is optional. A rule-based fallback is used when no Gemini API key is configured.</p></section>
    <section className="card"><h3>Assumptions & limitations</h3><ul className="list">{result.assumptions.map((x,i)=><li key={i}>{x}</li>)}</ul></section>
    </>:<section className="card"><h3>Your results will appear here</h3><p className="hint">Complete the assessment form and select Analyze business to calculate startup cost, monthly profit, ROI and feasibility.</p><div className="empty">No assessment generated yet.</div></section>}
    <section className="card no-print"><div className="flex justify-between items-center"><div><h3>Recent assessments</h3><p className="hint">Saved in this browser only.</p></div>{history.length>0&&<button className="btn danger" onClick={clearHistory}>Clear</button>}</div>
     {history.length?history.map(x=><div className="history-item" key={x.id}><div><strong>{x.input.businessName}</strong><small>{x.input.city} · {new Date(x.createdAt).toLocaleDateString()}</small></div><div className="flex items-center gap-2"><span className="pill">{x.feasibilityScore}/100</span><button className="btn secondary" onClick={()=>openHistory(x)}>Open</button></div></div>):<div className="empty">No saved assessments yet.</div>}
    </section>
   </aside>
  </div>
  <footer className="foot">BizPlan AI · Currency: PKR · Educational planning estimate only. Verify rent, market demand, competitors and costs locally before making financial decisions.</footer>
 </main>;
}
function Metric({label,value,sub,good}:{label:string;value:string;sub:string;good?:boolean}){return <div className="metric"><span>{label}</span><strong style={good===undefined?{}:{color:good?"#21834b":"#b33b45"}}>{value}</strong><small>{sub}</small></div>}
