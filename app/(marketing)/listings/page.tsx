import { createClient } from "@/lib/supabase/server";
import { ListingCard } from "@/components/listings/listing-card";
import { Badge } from "@/components/ui/badge";
import { LISTING_CATEGORIES, LISTING_CATEGORY_LABELS } from "@/lib/validations/listing";
import type { ListingCategory } from "@/types/database";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Listings",
  description: "Browse creator brands, newsletters, theme pages, and digital media businesses for sale.",
};

interface PageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default async function ListingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select("id, title, category, asking_price, currency, metrics, status")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (params.category && LISTING_CATEGORIES.includes(params.category as ListingCategory)) {
    query = query.eq("category", params.category);
  }

  if (params.q) {
    query = query.ilike("title", `%${params.q}%`);
  }

  const { data: listings } = await query.limit(48);

  return (
    <div className="container py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Browse listings</h1>
        <p className="mt-2 text-muted-foreground">
          Creator brands, newsletters, theme pages, and digital media businesses.
        </p>
      </div>

      {/* Category filters */}
      <div className="mb-8 flex flex-wrap gap-2">
        <a href="/listings">
          <Badge
            variant={!params.category ? "default" : "secondary"}
            className="cursor-pointer"
          >
            All
          </Badge>
        </a>
        {LISTING_CATEGORIES.map((cat) => (
          <a key={cat} href={`/listings?category=${cat}`}>
            <Badge
              variant={params.category === cat ? "default" : "secondary"}
              className="cursor-pointer"
            >
              {LISTING_CATEGORY_LABELS[cat]}
            </Badge>
          </a>
        ))}
      </div>

      {listings && listings.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="text-muted-foreground">
            No listings found.{" "}
            {params.category || params.q
              ? "Try adjusting your filters."
              : "Check back soon."}
          </p>
        </div>
      )}
    </div>
  );
}
