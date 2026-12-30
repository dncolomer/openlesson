import { jsonError } from "@/lib/api-error-envelope";
import { requireAuthenticatedUser } from "@/lib/api/require-auth";

export async function requirePlatformAdmin() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth;
  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (profile?.is_admin !== true) {
    return { ok: false as const, response: jsonError(403, "Forbidden") };
  }
  return auth;
}
