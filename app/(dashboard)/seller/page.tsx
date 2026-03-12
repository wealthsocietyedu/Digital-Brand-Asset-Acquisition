import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ListingStatusBadge } from "@/components/listings/listing-status-badge";
import { formatPrice, formatRelativeTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import type { Metadata } from "next";
import type { ListingStatus } from "@/types/database";

export const metadata: Metadata = { title: "Seller Dashboard" };

export default async function SellerDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [
    { data: listings },
    { data: pendingOffers },
    { data: transactions },
  ] = await Promise.all([
    supabase
      .from("listings")
      .select("id, title, status, asking_price, currency, created_at")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("offers")
      .select("id, amount, currency, status, created_at, listing:listings!listing_id(title)")
      .eq("seller_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("transactions")
      .select("id, amount, currency, status, created_at, listing:listings!listing_id(title)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const activeCount = listings?.filter((l) => l.status === "active").length ?? 0;
  const pendingCount = listings?.filter((l) => l.status === "pending_review").length ?? 0;

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Seller Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your listings, offers, and transactions.
          </p>
        </div>
        <Button asChild>
          <Link href="/seller/listings/new">New listing</Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Active listings" value={String(activeCount)} />
        <StatCard label="In review" value={String(pendingCount)} />
        <StatCard label="Pending offers" value={String(pendingOffers?.length ?? 0)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Listings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">My listings</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/seller/listings">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {listings && listings.length > 0 ? (
              <ul className="space-y-3">
                {listings.map((listing) => (
                  <li key={listing.id} className="flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <Link
                        href={`/seller/listings/${listing.id}`}
                        className="truncate font-medium hover:text-primary"
                      >
                        {listing.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(listing.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-sm">
                        {formatPrice(listing.asking_price, listing.currency)}
                      </span>
                      <ListingStatusBadge status={listing.status as ListingStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-4 text-center">
                <p className="text-sm text-muted-foreground">No listings yet.</p>
                <Button size="sm" className="mt-3" asChild>
                  <Link href="/seller/listings/new">Create your first listing</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending offers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pending offers</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/seller/offers">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingOffers && pendingOffers.length > 0 ? (
              <ul className="space-y-3">
                {pendingOffers.map((offer) => (
                  <li
                    key={offer.id}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {(offer.listing as unknown as { title: string } | null)?.title ?? "Listing"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(offer.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold">
                        {formatPrice(offer.amount, offer.currency)}
                      </span>
                      <Badge variant="warning" className="text-xs">
                        pending
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No pending offers.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-3xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
