import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export type DeliveryChannel = "grade" | "webhook";
export type DeliveryState = "posted" | "failed" | "skipped" | "pending";

/**
 * Records whether the LMS line item or the partner webhook accepted the result.
 * Writes `sessions.delivery_status` when the column exists, and the same object
 * under `metadata.delivery` so the reviewer page can read it before types refresh.
 */
export async function recordSessionDelivery(input: {
  identity?: string | null;
  flowId?: string | null;
  channel: DeliveryChannel;
  status: DeliveryState;
}): Promise<void> {
  const identity = String(input.identity || "").trim();
  const flowId = String(input.flowId || "").trim();
  if (!identity || !flowId || !isSupabaseAdminConfigured()) return;
  if (process.env.NODE_ENV === "test" && process.env.SIGNED_LAUNCH_USE_DB !== "1") return;
  try {
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient() as unknown as {
      from: (table: string) => {
        select: (cols: string) => {
          eq: (c: string, v: string) => {
            eq: (c2: string, v2: string) => {
              order: (c3: string, o: { ascending: boolean }) => {
                limit: (n: number) => {
                  maybeSingle: () => Promise<{
                    data: { id?: string; metadata?: unknown; delivery_status?: unknown } | null;
                  }>;
                };
              };
            };
          };
        };
        update: (row: Record<string, unknown>) => {
          eq: (c: string, v: string) => Promise<{ error: { message: string } | null }>;
        };
      };
    };
    const { data } = await admin
      .from("sessions")
      .select("id, metadata, delivery_status")
      .eq("identity", identity)
      .eq("verify_flow_id", flowId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data?.id) return;
    const previous =
      data.delivery_status && typeof data.delivery_status === "object"
        ? (data.delivery_status as Record<string, unknown>)
        : {};
    const metadata =
      data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata)
        ? { ...(data.metadata as Record<string, unknown>) }
        : {};
    const delivery = {
      ...(metadata.delivery && typeof metadata.delivery === "object"
        ? (metadata.delivery as Record<string, unknown>)
        : {}),
      ...previous,
      [input.channel]: input.status,
    };
    metadata.delivery = delivery;
    const updated = await admin
      .from("sessions")
      .update({ delivery_status: delivery, metadata })
      .eq("id", data.id);
    if (updated.error && /delivery_status|schema cache|column/i.test(updated.error.message)) {
      await admin.from("sessions").update({ metadata }).eq("id", data.id);
    }
  } catch (error) {
    console.error(
      "[delivery] could not record status",
      error instanceof Error ? error.message : error,
    );
  }
}

export function deliveryNoteFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const delivery = (metadata as { delivery?: { grade?: unknown; webhook?: unknown } }).delivery;
  if (!delivery) return null;
  if (delivery.grade === "failed") return "Grade not posted";
  if (delivery.webhook === "pending") return "Result waiting to be delivered";
  if (delivery.webhook === "posted") return "Result delivered";
  if (delivery.webhook === "failed") return "Result not delivered";
  return null;
}
