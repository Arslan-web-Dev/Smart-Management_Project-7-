import Link from "next/link";

export default function Home() {
  return (
    <main className="shell" style={{ maxWidth: 1180 }}>
      <header className="topbar">
        <Link href="/" className="brand">
          <div className="mark">SM</div>
          <div>
            <h1>SmartManage</h1>
            <p>INTEGRATED SMB MANAGEMENT PLATFORM</p>
          </div>
        </Link>
        <nav className="app-nav"><Link className="active" href="/">Overview</Link><Link href="/feasibility">Feasibility</Link><Link href="/budget">Budget maker</Link></nav>
      </header>

      <section className="hero">
        <div className="eyebrow">One workspace · Two powerful modules</div>
        <h2>Turn business decisions into confident next moves.</h2>
        <p>
          Evaluate a business opportunity with the Feasibility Advisor, then
          plan and control the people, tasks and costs needed to execute it
          with Budget Maker.
        </p>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 18,
        }}
      >
        <article className="card">
          <div style={{ fontSize: 28 }}>◈</div>
          <h3>Feasibility Advisor</h3>
          <p className="hint">
            Assess business ideas, startup capital, operating costs,
            profitability and provisional feasibility. The existing
            assessment workflow is preserved while the full advisor
            integration is prepared.
          </p>
          <Link className="btn primary" href="/feasibility">
            Open Feasibility Advisor →
          </Link>
        </article>

        <article className="card">
          <div style={{ fontSize: 28 }}>▦</div>
          <h3>Budget Maker</h3>
          <p className="hint">
            Create SMB projects, allocate budgets, plan team resources,
            assign tasks, record expenses and review budget utilization
            with reports.
          </p>
          <Link className="btn primary" href="/budget">
            Open Budget Maker →
          </Link>
        </article>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <h3>Integrated workflow</h3>
        <p className="hint">
          1. Evaluate a business opportunity → 2. Approve a project budget →
          3. Assign people and activities → 4. Track real spending →
          5. Review financial performance.
        </p>
      </section>

      <footer className="foot">
        SmartManage · Educational SMB project management platform · Financial
        values are entered in PKR.
      </footer>
    </main>
  );
}
