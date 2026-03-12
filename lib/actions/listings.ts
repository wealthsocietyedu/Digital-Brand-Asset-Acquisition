"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createListingSchema,
  updateListingSchema,
  adminReviewListingSchema,
} from "@/lib/validations/listing";
import type {
  CreateListingInput,
  UpdateListingInput,
  AdminReviewListingInput,
} from "@/lib/validations/listing";
import { writeAuditLog } from "@/lib/actions/audit";
import type { ActionResult } from "@/lib/actions/auth";

export async function createListing(
  input: CreateListingInput
): Promise<ActionResult & { listing_id?: string }> {
  const parsed = createListingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Verify seller role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || !["seller", "admin"].includes(profile.role)) {
    return { error: "Only sellers can create listings" };
  }

  const { data: listing, error } = await supabase
    .from("listings")
    .insert({
      ...parsed.data,
      seller_id: user.id,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) {
    console.error("createListing error:", error);
    return { error: "Failed to create listing" };
  }

  await writeAuditLog({
    action: "listing.created",
    entity_type: "listing",
    entity_id: listing.id,
  });

  revalidatePath("/seller/listings");
  return { success: true, listing_id: listing.id };
}

export async function updateListing(
  listing_id: string,
  input: UpdateListingInput
): Promise<ActionResult> {
  const parsed = updateListingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("listings")
    .update(parsed.data)
    .eq("id", listing_id)
    .eq("seller_id", user.id); // RLS also enforces this

  if (error) {
    console.error("updateListing error:", error);
    return { error: "Failed to update listing" };
  }

  await writeAuditLog({
    action: "listing.updated",
    entity_type: "listing",
    entity_id: listing_id,
  });

  revalidatePath(`/seller/listings/${listing_id}`);
  revalidatePath("/seller/listings");
  return { success: true };
}

export async function submitListingForReview(
  listing_id: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Only allow draft listings to be submitted
  const { data: listing } = await supabase
    .from("listings")
    .select("status, proof_urls")
    .eq("id", listing_id)
    .eq("seller_id", user.id)
    .single();

  if (!listing) return { error: "Listing not found" };
  if (listing.status !== "draft") {
    return { error: "Only draft listings can be submitted for review" };
  }
  if (!listing.proof_urls || listing.proof_urls.length === 0) {
    return { error: "You must upload at least one proof before submitting" };
  }

  const { error } = await supabase
    .from("listings")
    .update({ status: "pending_review" })
    .eq("id", listing_id)
    .eq("seller_id", user.id);

  if (error) return { error: "Failed to submit listing" };

  await writeAuditLog({
    action: "listing.submitted_for_review",
    entity_type: "listing",
    entity_id: listing_id,
  });

  revalidatePath("/seller/listings");
  revalidatePath("/admin/listings");
  return { success: true };
}

export async function adminReviewListing(
  input: AdminReviewListingInput
): Promise<ActionResult> {
  const parsed = adminReviewListingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Verify admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return { error: "Admin access required" };
  }

  const newStatus =
    parsed.data.action === "approve" ? "active" : "rejected";

  const { error } = await supabase
    .from("listings")
    .update({
      status: newStatus,
      rejection_reason:
        parsed.data.action === "reject"
          ? parsed.data.rejection_reason
          : null,
    })
    .eq("id", parsed.data.listing_id)
    .eq("status", "pending_review");

  if (error) return { error: "Failed to review listing" };

  await writeAuditLog({
    action: `listing.${parsed.data.action}d`,
    entity_type: "listing",
    entity_id: parsed.data.listing_id,
    metadata: {
      rejection_reason: parsed.data.rejection_reason,
    },
  });

  revalidatePath("/admin/listings");
  revalidatePath("/listings");
  return { success: true };
}

export async function toggleFavorite(
  listing_id: string
): Promise<ActionResult & { favorited?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Check if already favorited
  const { data: existing } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("listing_id", listing_id)
    .single();

  if (existing) {
    await supabase.from("favorites").delete().eq("id", existing.id);
    revalidatePath("/buyer/favorites");
    return { success: true, favorited: false };
  }

  await supabase.from("favorites").insert({
    user_id: user.id,
    listing_id,
  });

  revalidatePath("/buyer/favorites");
  return { success: true, favorited: true };
}
