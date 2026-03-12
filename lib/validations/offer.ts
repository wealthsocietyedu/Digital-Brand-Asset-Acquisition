import { z } from "zod";

export const createOfferSchema = z.object({
  listing_id: z.string().uuid("Invalid listing ID"),
  amount: z
    .number()
    .int("Amount must be a whole number of cents")
    .min(100, "Minimum offer is $1.00")
    .max(100_000_000_00, "Offer exceeds maximum"),
  currency: z.string().length(3).default("USD"),
  message: z
    .string()
    .max(1000, "Message must be 1000 characters or less")
    .optional(),
  expires_at: z.string().datetime().optional(),
});

export const counterOfferSchema = z.object({
  offer_id: z.string().uuid("Invalid offer ID"),
  amount: z
    .number()
    .int()
    .min(100, "Minimum counter-offer is $1.00"),
  message: z.string().max(1000).optional(),
});

export const respondToOfferSchema = z.object({
  offer_id: z.string().uuid("Invalid offer ID"),
  action: z.enum(["accept", "reject", "withdraw"]),
});

export type CreateOfferInput = z.infer<typeof createOfferSchema>;
export type CounterOfferInput = z.infer<typeof counterOfferSchema>;
export type RespondToOfferInput = z.infer<typeof respondToOfferSchema>;
