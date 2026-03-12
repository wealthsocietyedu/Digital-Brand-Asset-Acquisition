import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ListingStatusBadge } from "@/components/listings/listing-status-badge";
import { formatPrice, formatDate } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next";
import type { ListingStatus } from "@/types/database";

export const metadata: Metadata = { title: "My Listings" };

export default async function SellerListingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: listings } = await supabase
    .from("listings")
    .select("id, title, category, asking_price, currency, status, created_at")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My listings</h1>
        <Button asChild>
          <Link href="/seller/listings/new">New listing</Link>
        </Button>
      </div>

      {listings && listings.length > 0 ? (
        <div className="space-y-3">
          {listings.map((listing) => (
            <Card key={listing.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link
                    href={`/seller/listings/${listing.id}`}
                    className="truncate font-medium hover:text-primary"
                  >
                    {listing.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {listing.category} · {formatDate(listing.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold">
                    {formatPrice(listing.asking_price, listing.currency)}
                  </span>
                  <ListingStatusBadge status={listing.status as ListingStatus} />
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/seller/listings/${listing.id}`}>Edit</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-muted-foreground">You have no listings yet.</p>
          <Button className="mt-4" asChild>
            <Link href="/seller/listings/new">Create your first listing</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
