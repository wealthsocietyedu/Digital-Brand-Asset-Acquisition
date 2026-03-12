import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ListingStatusBadge } from "@/components/listings/listing-status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { adminReviewListing } from "@/lib/actions/listings";
import Link from "next/link";
import type { Metadata } from "next";
import type { ListingStatus } from "@/types/database";

export const metadata: Metadata = { title: "Admin — Listings" };

export default async function AdminListingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "admin") redirect("/buyer");

  const { data: listings } = await supabase
    .from("listings")
    .select("id, title, category, status, created_at, seller:profiles!seller_id(display_name)")
    .eq("status", "pending_review")
    .order("created_at", { ascending: true });

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Moderation queue</h1>
        <p className="mt-1 text-muted-foreground">
          Review and approve or reject submitted listings.
        </p>
      </div>

      {listings && listings.length > 0 ? (
        <div className="space-y-3">
          {listings.map((listing) => (
            <Card key={listing.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link
                    href={`/admin/listings/${listing.id}`}
                    className="truncate font-medium hover:text-primary"
                  >
                    {listing.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    <span className="capitalize">{listing.category}</span> · by{" "}
                    {(listing.seller as unknown as { display_name: string } | null)?.display_name ?? "Unknown"} ·{" "}
                    {formatDate(listing.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <ListingStatusBadge status={listing.status as ListingStatus} />
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/listings/${listing.id}`}>Review</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-muted-foreground">Moderation queue is empty.</p>
        </div>
      )}
    </div>
  );
}
