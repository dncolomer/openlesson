import { normalizeFrameAncestor } from "@/lib/security/frame-ancestors";

/**
 * When the organization has configured frame-ancestor origins, return_url must
 * match one of them. An empty list (or missing table) leaves public http(s)
 * validation as the only check.
 */
export async function returnUrlMatchesOrgFrameAncestors(
  organizationId: string,
  returnUrl: string,
): Promise<boolean> {
  const org = String(organizationId || "").trim();
  const href = String(returnUrl || "").trim();
  if (!org || !href) return true;
  if (process.env.NODE_ENV === "test" && process.env.SIGNED_LAUNCH_USE_DB !== "1") {
    return true;
  }
  try {
    const { createAdminClient, isSupabaseAdminConfigured } = await import(
      "@/lib/supabase/admin"
    );
    if (!isSupabaseAdminConfigured()) return true;
    const admin = createAdminClient() as unknown as {
      from: (name: string) => {
        select: (columns: string) => {
          eq: (
            column: string,
            value: string,
          ) => Promise<{ data: { origin?: unknown }[] | null; error: { message?: string } | null }>;
        };
      };
    };
    const { data, error } = await admin
      .from("organization_frame_ancestors")
      .select("origin")
      .eq("organization_id", org);
    if (error || !Array.isArray(data) || data.length === 0) return true;
    const allowed = data
      .map((row) => normalizeFrameAncestor((row as { origin?: unknown }).origin))
      .filter((origin): origin is string => Boolean(origin));
    if (!allowed.length) return true;
    return allowed.includes(new URL(href).origin);
  } catch {
    return true;
  }
}
