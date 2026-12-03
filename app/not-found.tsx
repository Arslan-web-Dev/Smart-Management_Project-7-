import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-shell">
      <section className="auth-card center">
        <span className="eyebrow">404</span>
        <h1>Page not found</h1>
        <p className="hint">
          The page you requested does not exist, or the record belongs to another
          account.
        </p>
        <div className="page-actions center">
          <Link href="/" className="btn secondary">
            Back to home
          </Link>
          <Link href="/dashboard" className="btn primary">
            Open dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
