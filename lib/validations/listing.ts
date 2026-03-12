import { z } from "zod";

export const LISTING_CATEGORIES = [
  "instagram",
  "tiktok",
  "youtube",
  "newsletter",
  "content_library",
  "brand_package",
  "media_business",
  "other",
] as const;

export const LISTING_CATEGORY_LABELS: Record<
  (typeof LISTING_CATEGORIES)[number],
  string
> = {
  instagram: "Instagram Theme Page",
  tiktok: "TikTok Page",
  youtube: "YouTube Channel",
  newsletter: "Newsletter",
  content_library: "Content Library",
  brand_package: "Brand Asset Package",
  media_business: "Digital Media Business",
  other: "Other",
};

export const listingMetricsSchema = z.object({
  followers: z.number().int().min(0).optional(),
  monthly_revenue: z.number().min(0).optional(),
  monthly_pageviews: z.number().int().min(0).optional(),
  subscribers: z.number().int().min(0).optional(),
  average_views: z.number().int().min(0).optional(),
  engagement_rate: z.number().min(0).max(100).optional(),
  age_months: z.number().int().min(0).optional(),
  niche: z.string().max(100).optional(),
});

export const createListingSchema = z.object({
  title: z
    .string()
    .min(10, "Title must be at least 10 characters")
    .max(120, "Title must be 120 characters or less"),
  description: z
    .string()
    .min(50, "Description must be at least 50 characters")
    .max(5000, "Description must be 5000 characters or less"),
  category: z.enum(LISTING_CATEGORIES, {
    errorMap: () => ({ message: "Please select a valid category" }),
  }),
  asking_price: z
    .number()
    .int("Price must be a whole number")
    .min(100, "Minimum asking price is $1.00")
    .max(100_000_000_00, "Maximum asking price is $100,000,000"), // cents
  currency: z.string().length(3).default("USD"),
  metrics: listingMetricsSchema.optional(),
});

export const updateListingSchema = createListingSchema.partial().extend({
  status: z
    .enum(["draft", "pending_review"] as const)
    .optional(),
});

export const adminReviewListingSchema = z.object({
  listing_id: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
  rejection_reason: z.string().min(10).max(500).optional(),
}).refine(
  (data) => data.action === "approve" || !!data.rejection_reason,
  { message: "Rejection reason is required when rejecting", path: ["rejection_reason"] }
);

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type AdminReviewListingInput = z.infer<typeof adminReviewListingSchema>;
export type ListingMetricsInput = z.infer<typeof listingMetricsSchema>;
