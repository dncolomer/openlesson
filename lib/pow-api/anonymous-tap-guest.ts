import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "@/lib/domain/types";

export async function createAnonymousTapGuest(
  supabase: SupabaseClient,
  input: {
    organizationId: string | null;
    createdByUserId: string;
    createdByApiKeyId?: string | null;
  },
): Promise<{ id: string }> {
  if (!isUuid(input.createdByUserId)) {
    throw new Error("createdByUserId is required");
  }

  const guestToken = crypto.randomUUID();
  const email = `anonymous+${guestToken}@tap-link.uncertain-systems`;

  const { data, error } = await supabase
    .from("organization_guest_users")
    .insert({
      organization_id: input.organizationId,
      email,
      created_by_user_id: input.createdByUserId,
      created_by_api_key_id: input.createdByApiKeyId || null,
      metadata: {
        type: "anonymous_tap_link",
      },
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create anonymous verification participant");
  }

  return { id: data.id };
}
