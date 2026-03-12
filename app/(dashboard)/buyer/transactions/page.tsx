import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatDate } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next";
import type { TransactionStatus } from "@/types/database";

export const metadata: Metadata = { title: "Transactions" };

const TX_STATUS_VARIANT: Record<TransactionStatus, "default" | "secondary" | "success" | "warning" | "destructive" | "info" | "outline"> = {
  initiated: "info",
  in_transfer: "warning",
  completed: "success",
  disputed: "destructive",
  cancelled: "secondary",
};

export default async function BuyerTransactionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: transactions } = await supabase
    .from("transactions")
    .select("*, listing:listings!listing_id(id, title)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-bold">Transactions</h1>

      {transactions && transactions.length > 0 ? (
        <div className="space-y-3">
          {transactions.map((tx) => (
            <Card key={tx.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link
                    href={`/buyer/transactions/${tx.id}`}
                    className="truncate font-medium hover:text-primary"
                  >
                    {(tx.listing as { title: string } | null)?.title ?? "Listing"}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(tx.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold">
                    {formatPrice(tx.amount, tx.currency)}
                  </span>
                  <Badge variant={TX_STATUS_VARIANT[tx.status as TransactionStatus]}>
                    {tx.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">No transactions yet.</p>
      )}
    </div>
  );
}
