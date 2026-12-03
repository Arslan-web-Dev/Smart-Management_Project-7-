"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, type AuthFormState } from "@/lib/actions/auth";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    forgotPasswordAction,
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      <div className="auth-heading">
        <span className="eyebrow">Password help</span>
        <h1>Reset your password</h1>
        <p>Enter the email address linked to your SmartManage account.</p>
      </div>

      {state?.error ? (
        <div className="banner banner-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state?.success ? (
        <div className="banner banner-success" role="status">
          {state.success}
        </div>
      ) : null}

      <label className="field">
        <span>Email address</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="you@business.com"
        />
      </label>

      <button type="submit" className="btn primary full-width" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>

      <p className="auth-switch">
        Remembered it? <Link href="/login">Back to sign in</Link>
      </p>
    </form>
  );
}
