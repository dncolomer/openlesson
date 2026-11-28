import type { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { jsonError } from "@/lib/api-error-envelope";
import type { ProductAccessOrg, ProductAccessProfile } from "@/lib/plans";

export type ProductAccessResult =
  | { ok: true; profile: ProductAccessProfile; org: ProductAccessOrg | null }
  | { ok: false; response: NextResponse };

export type ProductAccessSnapshot =
  | {
      ok: true;
      profile: ProductAccessProfile;
      org: ProductAccessOrg | null;
      hasPaidAccess: boolean;
    }
  | { ok: false; response: NextResponse };

/**
 * Credits-only product access: every authenticated account with a profile has
 * product access; individual verification sessions debit credits at claim time.
 */
export async function loadProductAccessSnapshot(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProductAccessSnapshot> {
  const { data: rawProfile, error } = await supabase
    .from("profiles")
    .select("is_admin, organization_id, credit_balance")
    .eq("id", userId)
    .single();

  if (error || !rawProfile) {
    return {
      ok: false,
      response: jsonError(403, "Profile not found", "profile_required"),
    };
  }

  const profile: ProductAccessProfile = {
    plan: "api_metered",
    subscription_status: "active",
    is_admin: rawProfile.is_admin === true,
    organization_id: rawProfile.organization_id ?? null,
    token_tier: null,
    token_validity_expires_at: null,
    current_period_end: null,
  };

  return {
    ok: true,
    profile,
    org: null,
    hasPaidAccess: true,
  };
}

export async function requireProductAccess(
  supabase: SupabaseClient,
  user: User
): Promise<ProductAccessResult> {
  const snapshot = await loadProductAccessSnapshot(supabase, user.id);
  if (!snapshot.ok) return snapshot;
  return { ok: true, profile: snapshot.profile, org: snapshot.org };
}
