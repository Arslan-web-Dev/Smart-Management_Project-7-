import type { Metadata } from "next";
import { PasswordForm, ProfileForm } from "@/components/settings/settings-forms";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Account settings | SmartManage" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const metadataName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const email = user?.email ?? "";
  const name = metadataName || email.split("@")[0] || "Account";

  return (
    <div>
      <header className="page-head">
        <div>
          <span className="page-overline">SMARTMANAGE / SETTINGS</span>
          <h1>Account settings</h1>
          <p>Manage your profile and sign-in security.</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Profile</h2>
              <p>Your display name appears in the workspace navigation.</p>
            </div>
          </div>
          <ProfileForm email={email} fullName={metadataName} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Account</h2>
              <p>Read-only account information from Supabase Auth.</p>
            </div>
          </div>
          <div className="account-card">
            <span className="avatar large">{initials(name)}</span>
            <div>
              <strong>{name}</strong>
              <small>{email}</small>
            </div>
          </div>
          <div className="account-details">
            <div>
              <small>Account created</small>
              <strong>{formatDateTime(user?.created_at)}</strong>
            </div>
            <div>
              <small>Last sign in</small>
              <strong>{formatDateTime(user?.last_sign_in_at)}</strong>
            </div>
            <div>
              <small>Email confirmed</small>
              <strong>{user?.email_confirmed_at ? "Yes" : "Not yet"}</strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Password</h2>
              <p>
                Confirm your current password before choosing a new one. You will
                stay signed in on this device.
              </p>
            </div>
          </div>
          <PasswordForm />
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Data &amp; privacy</h2>
              <p>How SmartManage isolates your records.</p>
            </div>
          </div>
          <ul className="list">
            <li>Every project, team member, task, expense and assessment is owned by your authenticated user account.</li>
            <li>Supabase Row Level Security blocks access to other users&apos; records.</li>
            <li>API routes derive your identity from the verified session cookie, never from a user id supplied by the browser.</li>
            <li>Service-role credentials are never sent to the browser.</li>
            <li>Assessment history and dashboards only read your own records.</li>
          </ul>
        </section>
      </div>

      <p className="page-foot">
        Need to delete your account or export all data? Account deletion is not
        automated in this build; use the Supabase dashboard with appropriate
        authorization.
      </p>
    </div>
  );
}
