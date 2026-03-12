import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { DashboardSidebar } from "@/components/shared/dashboard-sidebar";
import type { UserRole } from "@/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const headerList = await headers();
  const currentPath = headerList.get("x-pathname") ?? "";

  return (
    <div className="flex h-screen overflow-hidden">
      <DashboardSidebar
        role={profile.role as UserRole}
        currentPath={currentPath}
        displayName={profile.display_name}
      />
      <main className="flex-1 overflow-y-auto bg-background">
        {children}
      </main>
    </div>
  );
}
