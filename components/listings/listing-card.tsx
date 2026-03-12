import Link from "next/link";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatNumber } from "@/lib/utils";
import { LISTING_CATEGORY_LABELS } from "@/lib/validations/listing";
import type { Listing, ListingCategory } from "@/types/database";

interface ListingCardProps {
  listing: Pick<
    Listing,
    | "id"
    | "title"
    | "category"
    | "asking_price"
    | "currency"
    | "metrics"
    | "status"
  >;
}

export function ListingCard({ listing }: ListingCardProps) {
  const categoryLabel =
    LISTING_CATEGORY_LABELS[listing.category as ListingCategory] ??
    listing.category;

  return (
    <Link href={`/listings/${listing.id}`}>
      <Card className="group h-full cursor-pointer transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
        {/* Placeholder for listing image/thumbnail */}
        <div className="aspect-video w-full rounded-t-xl bg-gradient-to-br from-secondary to-muted" />

        <CardContent className="p-4">
          <div className="mb-2 flex items-start justify-between gap-2">
            <Badge variant="secondary" className="shrink-0 text-xs">
              {categoryLabel}
            </Badge>
            {listing.status === "sold" && (
              <Badge variant="outline" className="shrink-0 text-xs text-muted-foreground">
                Sold
              </Badge>
            )}
          </div>

          <h3 className="line-clamp-2 font-semibold leading-snug text-foreground group-hover:text-primary">
            {listing.title}
          </h3>

          {listing.metrics && (
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {listing.metrics.followers !== undefined && (
                <span>{formatNumber(listing.metrics.followers)} followers</span>
              )}
              {listing.metrics.subscribers !== undefined && (
                <span>
                  {formatNumber(listing.metrics.subscribers)} subscribers
                </span>
              )}
              {listing.metrics.monthly_revenue !== undefined && (
                <span>
                  {formatPrice(listing.metrics.monthly_revenue * 100, listing.currency)}/mo
                </span>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border px-4 py-3">
          <span className="text-lg font-bold text-foreground">
            {formatPrice(listing.asking_price, listing.currency)}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
