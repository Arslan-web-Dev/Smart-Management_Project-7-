"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app:error]", error.message);
  }, [error]);

  return (
    <main className="auth-shell">
      <section className="auth-card center">
        <span className="eyebrow">Unexpected error</span>
        <h1>Something went wrong</h1>
        <p className="hint">
          The request could not be completed. Your saved records are not affected.
        </p>
        <div className="page-actions center">
          <button type="button" className="btn primary" onClick={reset}>
            Try again
          </button>
          <Link href="/dashboard" className="btn secondary">
            Back to dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
