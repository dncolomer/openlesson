import type { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { jsonError } from "@/lib/api-error-envelope";

export type ProductAccessProfile = {
  is_admin: boolean;
  organization_id: string | null;
};

export type ProductAccessResult =
  | { ok: true; profile: ProductAccessProfile }
  | { ok: false; response: NextResponse };

export type ProductAccessSnapshot =
  | {
      ok: true;
      profile: ProductAccessProfile;
      hasPaidAccess: boolean;
    }
  | { ok: false; response: NextResponse };

/**
 * Cookie product access: every authenticated account with a profile may
 * use leftover cookie routes. Protocol hosting is billed outside the app.
 */
export async function loadProductAccessSnapshot(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProductAccessSnapshot> {
  const { data: rawProfile, error } = await supabase
    .from("profiles")
    .select("is_admin, organization_id")
    .eq("id", userId)
    .single();

  if (error || !rawProfile) {
    return {
      ok: false,
      response: jsonError(403, "Profile not found", "profile_required"),
    };
  }

  const profile: ProductAccessProfile = {
    is_admin: rawProfile.is_admin === true,
    organization_id: rawProfile.organization_id ?? null,
  };

  return {
    ok: true,
    profile,
    hasPaidAccess: true,
  };
}

export async function requireProductAccess(
  supabase: SupabaseClient,
  user: User
): Promise<ProductAccessResult> {
  const snapshot = await loadProductAccessSnapshot(supabase, user.id);
  if (!snapshot.ok) return snapshot;
  return { ok: true, profile: snapshot.profile };
}
