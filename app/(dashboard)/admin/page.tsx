import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListingStatusBadge } from "@/components/listings/listing-status-badge";
import { formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ListingStatus } from "@/types/database";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Verify admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "admin") redirect("/buyer");

  const [
    { data: pendingListings },
    { data: openDisputes },
    { data: recentAuditLogs },
    { count: totalUsers },
  ] = await Promise.all([
    supabase
      .from("listings")
      .select("id, title, category, created_at, seller:profiles!seller_id(display_name)")
      .eq("status", "pending_review")
      .order("created_at", { ascending: true })
      .limit(10),
    supabase
      .from("disputes")
      .select("id, reason, status, created_at, transaction:transactions!transaction_id(id)")
      .in("status", ["open", "under_review"])
      .order("created_at", { ascending: true })
      .limit(5),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, actor_id, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Moderation queue, disputes, and platform overview.
        </p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <StatCard label="Total users" value={String(totalUsers ?? 0)} />
        <StatCard
          label="Pending review"
          value={String(pendingListings?.length ?? 0)}
          urgent={!!pendingListings?.length}
        />
        <StatCard
          label="Open disputes"
          value={String(openDisputes?.length ?? 0)}
          urgent={!!openDisputes?.length}
        />
        <StatCard label="Today's logs" value={String(recentAuditLogs?.length ?? 0)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Moderation queue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Moderation queue
              {pendingListings && pendingListings.length > 0 && (
                <Badge variant="warning" className="ml-2">
                  {pendingListings.length}
                </Badge>
              )}
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/listings">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingListings && pendingListings.length > 0 ? (
              <ul className="space-y-3">
                {pendingListings.map((listing) => (
                  <li
                    key={listing.id}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/listings/${listing.id}`}
                        className="truncate font-medium hover:text-primary"
                      >
                        {listing.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        by {(listing.seller as unknown as { display_name: string } | null)?.display_name ?? "Unknown"} ·{" "}
                        {formatRelativeTime(listing.created_at)}
                      </p>
                    </div>
                    <ListingStatusBadge status={"pending_review" as ListingStatus} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Queue is clear.</p>
            )}
          </CardContent>
        </Card>

        {/* Open disputes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Open disputes
              {openDisputes && openDisputes.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {openDisputes.length}
                </Badge>
              )}
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/disputes">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {openDisputes && openDisputes.length > 0 ? (
              <ul className="space-y-3">
                {openDisputes.map((dispute) => (
                  <li key={dispute.id} className="text-sm">
                    <Link
                      href={`/admin/disputes/${dispute.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {dispute.reason.slice(0, 80)}
                      {dispute.reason.length > 80 ? "…" : ""}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(dispute.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No open disputes.</p>
            )}
          </CardContent>
        </Card>

        {/* Recent audit log */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent activity</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/audit-logs">Full log</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentAuditLogs && recentAuditLogs.length > 0 ? (
              <ul className="space-y-2">
                {recentAuditLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center gap-4 text-xs text-muted-foreground"
                  >
                    <span className="font-mono shrink-0 text-foreground">
                      {log.action}
                    </span>
                    <span>{log.entity_type}</span>
                    <span className="ml-auto shrink-0">
                      {formatRelativeTime(log.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No recent activity.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  urgent,
}: {
  label: string;
  value: string;
  urgent?: boolean;
}) {
  return (
    <Card className={urgent ? "border-amber-500/50" : ""}>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-1 text-3xl font-bold ${urgent ? "text-amber-400" : ""}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
