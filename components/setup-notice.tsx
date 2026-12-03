export function SetupNotice() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <span className="eyebrow">Configuration required</span>
        <h1>Connect Supabase to continue</h1>
        <p className="hint">
          SmartManage needs a Supabase project before authentication and
          persistence can work. Create a <code>.env.local</code> file with the
          variables below, then restart the development server.
        </p>
        <pre className="env-sample">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional server-side AI recommendations
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash`}
        </pre>
        <p className="hint">
          Only the URL and publishable key are needed. Data access is scoped to
          the signed-in user by Row Level Security. Never put a service-role key
          in a browser-exposed variable. See <code>.env.example</code> and the
          README for setup details.
        </p>
      </section>
    </main>
  );
}
