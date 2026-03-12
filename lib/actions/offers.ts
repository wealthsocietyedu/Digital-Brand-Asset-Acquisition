"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createOfferSchema,
  respondToOfferSchema,
} from "@/lib/validations/offer";
import type {
  CreateOfferInput,
  RespondToOfferInput,
} from "@/lib/validations/offer";
import { writeAuditLog } from "@/lib/actions/audit";
import type { ActionResult } from "@/lib/actions/auth";

export async function createOffer(
  input: CreateOfferInput
): Promise<ActionResult & { offer_id?: string }> {
  const parsed = createOfferSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Fetch the listing to validate it's active and get the seller_id
  const { data: listing } = await supabase
    .from("listings")
    .select("id, seller_id, status")
    .eq("id", parsed.data.listing_id)
    .single();

  if (!listing || listing.status !== "active") {
    return { error: "Listing is not available" };
  }

  if (listing.seller_id === user.id) {
    return { error: "You cannot make an offer on your own listing" };
  }

  const { data: offer, error } = await supabase
    .from("offers")
    .insert({
      listing_id: parsed.data.listing_id,
      buyer_id: user.id,
      seller_id: listing.seller_id,
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      message: parsed.data.message ?? null,
      expires_at: parsed.data.expires_at ?? null,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    console.error("createOffer error:", error);
    return { error: "Failed to create offer" };
  }

  await writeAuditLog({
    action: "offer.created",
    entity_type: "offer",
    entity_id: offer.id,
    metadata: { listing_id: parsed.data.listing_id, amount: parsed.data.amount },
  });

  revalidatePath("/buyer/offers");
  revalidatePath("/seller/offers");
  return { success: true, offer_id: offer.id };
}

export async function respondToOffer(
  input: RespondToOfferInput
): Promise<ActionResult> {
  const parsed = respondToOfferSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Fetch offer to verify the user is the correct party
  const { data: offer } = await supabase
    .from("offers")
    .select("id, buyer_id, seller_id, status, listing_id, amount, currency")
    .eq("id", parsed.data.offer_id)
    .single();

  if (!offer || offer.status !== "pending") {
    return { error: "Offer not found or already resolved" };
  }

  // accept/reject = seller action; withdraw = buyer action
  if (
    parsed.data.action !== "withdraw" &&
    offer.seller_id !== user.id
  ) {
    return { error: "Only the seller can accept or reject this offer" };
  }
  if (parsed.data.action === "withdraw" && offer.buyer_id !== user.id) {
    return { error: "Only the buyer can withdraw this offer" };
  }

  const statusMap = {
    accept: "accepted",
    reject: "rejected",
    withdraw: "withdrawn",
  } as const;

  const { error } = await supabase
    .from("offers")
    .update({ status: statusMap[parsed.data.action] })
    .eq("id", parsed.data.offer_id);

  if (error) return { error: "Failed to update offer" };

  // If accepted, create a transaction
  if (parsed.data.action === "accept") {
    const { error: txError } = await supabase.from("transactions").insert({
      listing_id: offer.listing_id,
      offer_id: offer.id,
      buyer_id: offer.buyer_id,
      seller_id: offer.seller_id,
      amount: offer.amount,
      currency: offer.currency,
      status: "initiated",
    });

    if (txError) {
      console.error("createTransaction error:", txError);
      return { error: "Offer accepted but failed to create transaction" };
    }

    // Mark listing as sold
    await supabase
      .from("listings")
      .update({ status: "sold" })
      .eq("id", offer.listing_id);
  }

  await writeAuditLog({
    action: `offer.${parsed.data.action}d`,
    entity_type: "offer",
    entity_id: offer.id,
  });

  revalidatePath("/buyer/offers");
  revalidatePath("/seller/offers");
  revalidatePath("/buyer/transactions");
  revalidatePath("/seller/transactions");
  return { success: true };
}
