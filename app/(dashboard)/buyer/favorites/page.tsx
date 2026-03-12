import { createClient } from "@/lib/supabase/server";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved Listings" };

export default async function FavoritesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: favorites } = await supabase
    .from("favorites")
    .select(
      "listing:listings!listing_id(id, title, category, asking_price, currency, metrics, status)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const listings = ((favorites ?? [])
    .map((f) => f.listing)
    .filter(Boolean) as unknown) as Array<{
    id: string;
    title: string;
    category: string;
    asking_price: number;
    currency: string;
    metrics: Record<string, unknown> | null;
    status: string;
  }>;

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold">Saved listings</h1>
      {listings.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <ListingCard key={listing.id} listing={listing as any} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-muted-foreground">
            You have no saved listings yet.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/listings">Browse listings</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
