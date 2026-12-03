"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordAction, type AuthFormState } from "@/lib/actions/auth";

export function ResetPasswordForm({ hasSession }: { hasSession: boolean }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    resetPasswordAction,
    null,
  );

  if (!hasSession) {
    return (
      <div className="auth-form">
        <div className="auth-heading">
          <span className="eyebrow">Link expired</span>
          <h1>Request a new reset link</h1>
          <p>
            This password reset session is missing or has expired. Request a new
            email to set your password.
          </p>
        </div>
        <Link className="btn primary full-width" href="/forgot-password">
          Request a reset link
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form">
      <div className="auth-heading">
        <span className="eyebrow">Choose a new password</span>
        <h1>Set your password</h1>
        <p>Use at least 8 characters. You will be signed out after the change.</p>
      </div>

      {state?.error ? (
        <div className="banner banner-error" role="alert">
          {state.error}
        </div>
      ) : null}

      <label className="field">
        <span>New password</span>
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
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
          placeholder="Repeat the new password"
        />
      </label>

      <button type="submit" className="btn primary full-width" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </button>

      <p className="auth-switch">
        <Link href="/login">Back to sign in</Link>
      </p>
    </form>
  );
}
