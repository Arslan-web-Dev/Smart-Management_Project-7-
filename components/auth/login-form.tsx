"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthFormState } from "@/lib/actions/auth";

export function LoginForm({
  next,
  resetSuccess,
  linkError,
}: {
  next: string;
  resetSuccess: boolean;
  linkError: boolean;
}) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    loginAction,
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      <input type="hidden" name="next" value={next} />
      <div className="auth-heading">
        <span className="eyebrow">Welcome back</span>
        <h1>Sign in to SmartManage</h1>
        <p>Manage budgets, teams, tasks, expenses and feasibility assessments.</p>
      </div>

      {resetSuccess ? (
        <div className="banner banner-success" role="status">
          Your password was updated. Sign in with the new password.
        </div>
      ) : null}
      {linkError ? (
        <div className="banner banner-error" role="alert">
          That confirmation or reset link is invalid or expired. Request a new
          email and try again.
        </div>
      ) : null}
      {state?.error ? (
        <div className="banner banner-error" role="alert">
          {state.error}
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
      <label className="field">
        <span>Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          minLength={8}
          placeholder="Your password"
        />
      </label>

      <div className="auth-form-row">
        <Link href="/forgot-password" className="text-link">
          Forgot password?
        </Link>
      </div>

      <button type="submit" className="btn primary full-width" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="auth-switch">
        New to SmartManage? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}
