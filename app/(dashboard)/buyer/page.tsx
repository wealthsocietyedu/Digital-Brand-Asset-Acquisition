import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Buyer Dashboard" };

export default async function BuyerDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [
    { data: favoritesCount },
    { data: activeOffers },
    { data: transactions },
    { data: recentListings },
  ] = await Promise.all([
    supabase
      .from("favorites")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("offers")
      .select("id, amount, currency, status, created_at, listing:listings!listing_id(title)")
      .eq("buyer_id", user.id)
      .in("status", ["pending"])
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("transactions")
      .select("id, amount, currency, status, created_at, listing:listings!listing_id(title)")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("listings")
      .select("id, title, category, asking_price, currency")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Buyer Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Manage your offers, favorites, and transactions.
        </p>
      </div>

      {/* Stats row */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Saved listings" value={String(favoritesCount ?? 0)} />
        <StatCard label="Pending offers" value={String(activeOffers?.length ?? 0)} />
        <StatCard label="Transactions" value={String(transactions?.length ?? 0)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active offers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pending offers</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/buyer/offers">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {activeOffers && activeOffers.length > 0 ? (
              <ul className="space-y-3">
                {activeOffers.map((offer) => (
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
                        {offer.status}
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

        {/* Recent transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Transactions</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/buyer/transactions">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {transactions && transactions.length > 0 ? (
              <ul className="space-y-3">
                {transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {(tx.listing as unknown as { title: string } | null)?.title ?? "Listing"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(tx.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold">
                        {formatPrice(tx.amount, tx.currency)}
                      </span>
                      <Badge
                        variant={tx.status === "completed" ? "success" : "info"}
                        className="text-xs"
                      >
                        {tx.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No transactions yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Browse CTA */}
      <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center">
        <p className="font-medium">Looking for something to buy?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse active listings from verified sellers.
        </p>
        <Button className="mt-4" asChild>
          <Link href="/listings">Browse listings</Link>
        </Button>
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
