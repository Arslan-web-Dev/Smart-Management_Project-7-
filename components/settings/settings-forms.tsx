"use client";

import { useActionState } from "react";
import {
  updatePasswordAction,
  updateProfileAction,
  type SettingsState,
} from "@/lib/actions/settings";

function Banner({ state }: { state: SettingsState }) {
  if (!state) return null;
  if (state.error) {
    return (
      <div className="banner banner-error" role="alert">
        {state.error}
      </div>
    );
  }
  if (state.success) {
    return (
      <div className="banner banner-success" role="status">
        {state.success}
      </div>
    );
  }
  return null;
}

export function ProfileForm({
  email,
  fullName,
}: {
  email: string;
  fullName: string;
}) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    updateProfileAction,
    null,
  );

  return (
    <form action={formAction} className="settings-form">
      <Banner state={state} />
      <label className="field">
        <span>Full name</span>
        <input
          type="text"
          name="fullName"
          defaultValue={fullName}
          required
          minLength={2}
          maxLength={120}
        />
      </label>
      <label className="field">
        <span>Email address</span>
        <input type="email" value={email} disabled readOnly />
      </label>
      <p className="panel-note">
        Email changes are not enabled in this build. Contact the workspace
        administrator or use Supabase Auth to update the email address.
      </p>
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    updatePasswordAction,
    null,
  );

  return (
    <form action={formAction} className="settings-form">
      <Banner state={state} />
      <label className="field">
        <span>Current password</span>
        <input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
        />
      </label>
      <div className="form-grid">
        <label className="field">
          <span>New password</span>
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </label>
        <label className="field">
          <span>Confirm new password</span>
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </label>
      </div>
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
