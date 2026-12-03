import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/format";

export const metadata: Metadata = { title: "Sign in | SmartManage" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextParam = typeof params.next === "string" ? params.next : "/dashboard";
  const resetSuccess = params.reset === "1";
  const linkError = params.error === "link";

  return (
    <LoginForm
      next={safeNextPath(nextParam)}
      resetSuccess={resetSuccess}
      linkError={linkError}
    />
  );
}
