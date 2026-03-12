import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatPrice, formatNumber, formatDate } from "@/lib/utils";
import { LISTING_CATEGORY_LABELS } from "@/lib/validations/listing";
import type { Metadata } from "next";
import type { ListingCategory } from "@/types/database";
import Link from "next/link";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("title, description")
    .eq("id", id)
    .single();

  if (!data) return { title: "Listing not found" };

  return {
    title: data.title,
    description: data.description.slice(0, 160),
  };
}

export default async function ListingDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: listing } = await supabase
    .from("listings")
    .select(`
      *,
      seller:profiles!seller_id (
        id,
        display_name,
        avatar_url,
        verified,
        trust_score,
        created_at
      )
    `)
    .eq("id", id)
    .eq("status", "active")
    .single();

  if (!listing) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isFavorited = false;
  if (user) {
    const { data: fav } = await supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("listing_id", id)
      .single();
    isFavorited = !!fav;
  }

  const categoryLabel =
    LISTING_CATEGORY_LABELS[listing.category as ListingCategory] ?? listing.category;

  return (
    <div className="container py-10">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Hero placeholder */}
          <div className="aspect-video w-full rounded-xl bg-gradient-to-br from-secondary to-muted" />

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{categoryLabel}</Badge>
              {listing.featured && (
                <Badge variant="info">Featured</Badge>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-bold">{listing.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Listed {formatDate(listing.created_at)}
            </p>

            <Separator className="my-6" />

            <div className="prose prose-sm prose-invert max-w-none">
              <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                {listing.description}
              </p>
            </div>

            {/* Metrics */}
            {listing.metrics && Object.keys(listing.metrics).length > 0 && (
              <>
                <Separator className="my-6" />
                <h2 className="mb-4 text-xl font-semibold">Key metrics</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {listing.metrics.followers !== undefined && (
                    <MetricCard
                      label="Followers"
                      value={formatNumber(listing.metrics.followers)}
                    />
                  )}
                  {listing.metrics.subscribers !== undefined && (
                    <MetricCard
                      label="Subscribers"
                      value={formatNumber(listing.metrics.subscribers)}
                    />
                  )}
                  {listing.metrics.average_views !== undefined && (
                    <MetricCard
                      label="Avg. views"
                      value={formatNumber(listing.metrics.average_views)}
                    />
                  )}
                  {listing.metrics.engagement_rate !== undefined && (
                    <MetricCard
                      label="Engagement"
                      value={`${listing.metrics.engagement_rate.toFixed(1)}%`}
                    />
                  )}
                  {listing.metrics.monthly_revenue !== undefined && (
                    <MetricCard
                      label="Monthly revenue"
                      value={formatPrice(
                        listing.metrics.monthly_revenue * 100,
                        listing.currency
                      )}
                    />
                  )}
                  {listing.metrics.age_months !== undefined && (
                    <MetricCard
                      label="Age"
                      value={`${listing.metrics.age_months} months`}
                    />
                  )}
                  {listing.metrics.niche && (
                    <MetricCard label="Niche" value={listing.metrics.niche} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Price + CTA */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-4">
                <span className="text-3xl font-bold">
                  {formatPrice(listing.asking_price, listing.currency)}
                </span>
                <span className="ml-2 text-sm text-muted-foreground">asking price</span>
              </div>

              {user ? (
                user.id !== listing.seller_id ? (
                  <div className="space-y-2">
                    <Button className="w-full" asChild>
                      <Link href={`/buyer/offers/new?listing=${listing.id}`}>
                        Make an offer
                      </Link>
                    </Button>
                    <Button variant="outline" className="w-full" asChild>
                      <Link href={`/buyer/messages/new?listing=${listing.id}&seller=${listing.seller_id}`}>
                        Message seller
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">This is your listing.</p>
                )
              ) : (
                <div className="space-y-2">
                  <Button className="w-full" asChild>
                    <Link href="/login">Sign in to make an offer</Link>
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    <Link href="/register" className="hover:text-foreground underline">
                      Create an account
                    </Link>{" "}
                    to get started
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Seller info */}
          {listing.seller && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Seller
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                    {(listing.seller.display_name ?? "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">
                      {listing.seller.display_name ?? "Seller"}
                    </p>
                    {listing.seller.verified && (
                      <Badge variant="success" className="mt-1 text-xs">
                        Verified
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Member since {formatDate(listing.seller.created_at)}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Trust notice */}
          <Card className="border-dashed">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">
                All listings on BrandBridge are reviewed by our team. Never
                transfer assets or funds outside of the BrandBridge platform.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/50 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
