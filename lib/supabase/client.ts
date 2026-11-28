import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getPublicEnv } from "@/lib/env.public";

export type SupabaseBrowserClient = SupabaseClient<Database>;

let client: SupabaseBrowserClient | null = null;

export function createClient(): SupabaseBrowserClient {
  if (client) return client;

  const env = getPublicEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase environment variables not set. Using placeholder values for build.");
    client = createBrowserClient<Database>(
      "https://placeholder.supabase.co",
      "placeholder-key",
    );
    return client;
  }

  client = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  return client;
}
