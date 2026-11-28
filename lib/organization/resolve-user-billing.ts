import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrgBillingRow, ResolvedBillingEntity } from "@/lib/billing-entity";
import type { UserProfile } from "@/lib/plans";
import { loadUsageProfile, type UsageProfileRow } from "@/lib/usage-metrics";

const ORG_SELECT = "id, kind, archived_at";

export async function loadOrgBillingRow(
  organizationId: string | null | undefined,
  client?: SupabaseClient
): Promise<OrgBillingRow | null> {
  if (!organizationId) return null;
  const db = client || createAdminClient();
  const { data } = await db
    .from("organizations")
    .select(ORG_SELECT)
    .eq("id", organizationId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    plan: "api_metered",
    subscription_status: "active",
    current_period_end: null,
    extra_lessons: 0,
    billing_mode: "credits",
    kind: data.kind,
    archived_at: data.archived_at,
  };
}

export type ResolvedUserBilling = {
  profile: UsageProfileRow;
  org: OrgBillingRow | null;
  entity: ResolvedBillingEntity;
  userProfile: UserProfile;
};

/**
 * Credits-only billing resolution: every active account is entitled to use
 * protocols, knowledge regions, and the REST/MCP API; credits govern session runs.
 */
export async function resolveUserBilling(
  supabase: SupabaseClient,
  userId: string
): Promise<ResolvedUserBilling | { error: string }> {
  const { profile, error } = await loadUsageProfile(supabase, userId);
  if (error || !profile) {
    return { error: error || "Profile not found" };
  }

  const org = await loadOrgBillingRow(profile.organization_id);
  const isAdmin = profile.is_admin === true;
  const entity: ResolvedBillingEntity = isAdmin
    ? {
        source: "admin",
        plan: "api_metered",
        limit: null,
        isAdmin: true,
        entitled: true,
      }
    : {
        source: "user",
        plan: "api_metered",
        limit: null,
        isAdmin: false,
        entitled: true,
        subscriptionStatus: "active",
        currentPeriodEnd: null,
        extraLessons: 0,
      };
  const userProfile: UserProfile = {
    plan: "api_metered",
    is_admin: isAdmin,
    extra_lessons: 0,
    extra_workspaces: 0,
    subscription_status: "active",
    current_period_end: null,
    token_tier: null,
    token_validity_expires_at: null,
  };

  return { profile, org, entity, userProfile };
}

/** Credits-only: all authenticated users may access the REST/MCP API. */
export async function userHasOrgApiAccess(
  supabase: SupabaseClient,
  userId: string
): Promise<boolean> {
  const resolved = await resolveUserBilling(supabase, userId);
  return !("error" in resolved);
}

/** Credits-only: active (non-archived) organizations have API access. */
export async function organizationHasApiAccess(organizationId: string | null): Promise<boolean> {
  if (!organizationId) return false;
  const org = await loadOrgBillingRow(organizationId);
  return Boolean(org && !org.archived_at);
}
