import { z } from "zod";

export const createDisputeSchema = z.object({
  transaction_id: z.string().uuid("Invalid transaction ID"),
  reason: z
    .string()
    .min(20, "Please describe the issue in at least 20 characters")
    .max(2000, "Reason must be 2000 characters or less"),
});

export const resolveDisputeSchema = z.object({
  dispute_id: z.string().uuid("Invalid dispute ID"),
  status: z.enum(["resolved", "closed"] as const),
  resolution_notes: z
    .string()
    .min(10, "Resolution notes must be at least 10 characters")
    .max(2000),
});

export type CreateDisputeInput = z.infer<typeof createDisputeSchema>;
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;
