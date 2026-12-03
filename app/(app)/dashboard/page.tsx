import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard | SmartManage" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const metadataName =
    typeof data.user?.user_metadata?.full_name === "string"
      ? data.user.user_metadata.full_name
      : data.user?.email?.split("@")[0] ?? "";
  return <DashboardView displayName={metadataName} />;
}
