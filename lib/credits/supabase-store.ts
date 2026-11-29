import type { SupabaseClient } from "@supabase/supabase-js";
import { createMemoryCreditStore, type CreditStore } from "@/lib/credits/store";

/**
 * Credits tables are gone. Callers that still ask for a store get an
 * in-memory no-op so they cannot write dropped columns.
 */
export function createSupabaseCreditStore(_client: SupabaseClient): CreditStore {
  void _client;
  return createMemoryCreditStore();
}
