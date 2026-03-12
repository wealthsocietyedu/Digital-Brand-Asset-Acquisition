import { z } from "zod";

export const sendMessageSchema = z.object({
  conversation_id: z.string().uuid("Invalid conversation ID"),
  body: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message must be 2000 characters or less"),
});

export const startConversationSchema = z.object({
  listing_id: z.string().uuid("Invalid listing ID"),
  seller_id: z.string().uuid("Invalid seller ID"),
  initial_message: z
    .string()
    .min(1, "Opening message cannot be empty")
    .max(2000),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type StartConversationInput = z.infer<typeof startConversationSchema>;
