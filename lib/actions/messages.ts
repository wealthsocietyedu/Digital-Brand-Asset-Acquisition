"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  sendMessageSchema,
  startConversationSchema,
} from "@/lib/validations/message";
import type {
  SendMessageInput,
  StartConversationInput,
} from "@/lib/validations/message";
import type { ActionResult } from "@/lib/actions/auth";

export async function startConversation(
  input: StartConversationInput
): Promise<ActionResult & { conversation_id?: string }> {
  const parsed = startConversationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  if (user.id === parsed.data.seller_id) {
    return { error: "You cannot message yourself" };
  }

  // Upsert conversation (unique constraint: listing_id + buyer_id + seller_id)
  const { data: conversation, error } = await supabase
    .from("conversations")
    .upsert(
      {
        listing_id: parsed.data.listing_id,
        buyer_id: user.id,
        seller_id: parsed.data.seller_id,
      },
      { onConflict: "listing_id,buyer_id,seller_id", ignoreDuplicates: false }
    )
    .select("id")
    .single();

  if (error || !conversation) {
    console.error("startConversation error:", error);
    return { error: "Failed to start conversation" };
  }

  // Send initial message
  await supabase.from("messages").insert({
    conversation_id: conversation.id,
    sender_id: user.id,
    body: parsed.data.initial_message,
  });

  revalidatePath("/buyer/messages");
  revalidatePath("/seller/messages");
  return { success: true, conversation_id: conversation.id };
}

export async function sendMessage(
  input: SendMessageInput
): Promise<ActionResult> {
  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // RLS will reject if user is not a participant
  const { error } = await supabase.from("messages").insert({
    conversation_id: parsed.data.conversation_id,
    sender_id: user.id,
    body: parsed.data.body,
  });

  if (error) {
    console.error("sendMessage error:", error);
    return { error: "Failed to send message" };
  }

  revalidatePath(`/buyer/messages/${parsed.data.conversation_id}`);
  revalidatePath(`/seller/messages/${parsed.data.conversation_id}`);
  return { success: true };
}
