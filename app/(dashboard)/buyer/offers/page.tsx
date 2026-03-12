import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatDate } from "@/lib/utils";
import type { Metadata } from "next";
import type { OfferStatus } from "@/types/database";

export const metadata: Metadata = { title: "My Offers" };

const OFFER_STATUS_VARIANT: Record<OfferStatus, "default" | "secondary" | "success" | "warning" | "destructive" | "outline" | "info"> = {
  pending: "warning",
  accepted: "success",
  rejected: "destructive",
  countered: "info",
  withdrawn: "secondary",
  expired: "outline",
};

export default async function BuyerOffersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: offers } = await supabase
    .from("offers")
    .select("*, listing:listings!listing_id(id, title)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold">My offers</h1>

      {offers && offers.length > 0 ? (
        <div className="space-y-3">
          {offers.map((offer) => (
            <Card key={offer.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {(offer.listing as { title: string } | null)?.title ?? "Listing"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(offer.created_at)}
                    {offer.message && (
                      <span className="ml-2 italic">&ldquo;{offer.message.slice(0, 60)}&rdquo;</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold">
                    {formatPrice(offer.amount, offer.currency)}
                  </span>
                  <Badge variant={OFFER_STATUS_VARIANT[offer.status as OfferStatus]}>
                    {offer.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          You have not made any offers yet.
        </p>
      )}
    </div>
  );
}
