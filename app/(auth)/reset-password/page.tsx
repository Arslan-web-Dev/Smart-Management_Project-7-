import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Set a new password | SmartManage" };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  let hasSession = false;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      hasSession = Boolean(data.user);
    } catch {
      hasSession = false;
    }
  }
  return <ResetPasswordForm hasSession={hasSession} />;
}
