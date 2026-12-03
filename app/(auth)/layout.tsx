import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Link href="/" className="app-brand auth-brand">
          <span className="brand-mark">SM</span>
          <span>
            <strong>SmartManage</strong>
            <small>INTEGRATED SMB MANAGEMENT</small>
          </span>
        </Link>
        <div className="auth-aside-copy">
          <span className="eyebrow">One secure workspace</span>
          <h2>Budgets, people, tasks and feasibility in one place.</h2>
          <ul>
            <li>Private, owner-scoped records</li>
            <li>Live budget utilization</li>
            <li>Saved feasibility assessments</li>
            <li>Optional Gemini recommendations</li>
          </ul>
        </div>
        <Link href="/" className="text-link auth-home-link">
          ← Back to home
        </Link>
      </aside>
      <section className="auth-panel">
        {!isSupabaseConfigured() ? (
          <div className="banner banner-error" role="alert">
            Supabase is not configured. Add the environment variables from{" "}
            <code>.env.example</code> and restart the app.
          </div>
        ) : null}
        {children}
      </section>
    </div>
  );
}
