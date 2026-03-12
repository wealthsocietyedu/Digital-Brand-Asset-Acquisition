"use server";

import { createClient } from "@/lib/supabase/server";

interface AuditLogInput {
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Writes an audit log entry for the current authenticated user.
 * Silently fails — audit logs must never break the main operation.
 */
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("audit_logs").insert({
      actor_id: user?.id ?? null,
      action: input.action,
      entity_type: input.entity_type,
      entity_id: input.entity_id ?? null,
      metadata: input.metadata ?? {},
    });
  } catch (err) {
    // Intentionally silent — audit failures must not break user flows
    console.error("audit_log write failed:", err);
  }
}
