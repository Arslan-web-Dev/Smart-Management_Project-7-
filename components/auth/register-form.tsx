"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthFormState } from "@/lib/actions/auth";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    registerAction,
    null,
  );

  return (
    <form action={formAction} className="auth-form">
      <div className="auth-heading">
        <span className="eyebrow">Create your workspace</span>
        <h1>Start using SmartManage</h1>
        <p>Your projects, team, tasks and assessments stay private to your account.</p>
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
        <span>Full name</span>
        <input
          type="text"
          name="fullName"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
          placeholder="Your full name"
        />
      </label>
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
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </label>
      <label className="field">
        <span>Confirm password</span>
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Repeat your password"
        />
      </label>

      <button type="submit" className="btn primary full-width" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>

      <p className="auth-switch">
        Already registered? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}
