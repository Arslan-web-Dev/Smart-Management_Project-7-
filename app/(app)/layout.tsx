import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SidebarNav } from "@/components/sidebar-nav";
import { SetupNotice } from "@/components/setup-notice";
import { ToastProvider } from "@/components/toast";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) return <SetupNotice />;

  let user = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    return <SetupNotice />;
  }

  if (!user) redirect("/login");

  const metadataName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const name = metadataName || user.email?.split("@")[0] || "Account";
  const email = user.email ?? "";

  return (
    <ToastProvider>
      <div className="app-shell">
        <SidebarNav name={name} email={email} />
        <main className="app-main">{children}</main>
      </div>
    </ToastProvider>
  );
}
