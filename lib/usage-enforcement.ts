import type { SupabaseClient } from "@supabase/supabase-js";

export type ProofOfWorkAllowanceProfile = {
  is_admin: boolean;
  organization_id: string | null;
  is_org_admin: boolean;
};

export type ProofOfWorkAllowanceResult = {
  allowed: boolean;
  reason?: string;
  isAdmin: boolean;
  profile: ProofOfWorkAllowanceProfile | null;
};

/**
 * PoW submission allowance: verifies the owner profile exists.
 * Hosting is billed outside the app; live session uploads are never quota-blocked.
 */
export async function checkProofOfWorkSubmissionAllowance(
  supabase: SupabaseClient,
  userId: string
): Promise<ProofOfWorkAllowanceResult> {
  const { data, error } = await supabase
    .from("profiles")
    .select("is_admin, organization_id, is_org_admin")
    .eq("id", userId)
    .single();
  if (error || !data) {
    return {
      allowed: false,
      reason: "Profile not found",
      isAdmin: false,
      profile: null,
    };
  }
  const row = data as Record<string, unknown>;
  const profile: ProofOfWorkAllowanceProfile = {
    is_admin: row.is_admin === true,
    organization_id: typeof row.organization_id === "string" ? row.organization_id : null,
    is_org_admin: row.is_org_admin === true,
  };
  return {
    allowed: true,
    isAdmin: profile.is_admin,
    profile,
  };
}

/**
 * Thrown when Proof-of-Work submission is blocked by profile/quota checks.
 * REST agents map this to HTTP 402 + error.code = "usage_limit_reached".
 */
export class UsageLimitReachedError extends Error {
  readonly code = "usage_limit_reached" as const;

  constructor(message: string) {
    super(message);
    this.name = "UsageLimitReachedError";
  }
}

export function isUsageLimitReachedError(error: unknown): error is UsageLimitReachedError {
  return error instanceof UsageLimitReachedError;
}

export async function assertCanSubmitProofOfWork(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const check = await checkProofOfWorkSubmissionAllowance(supabase, userId);
  if (!check.allowed) {
    throw new UsageLimitReachedError(check.reason || "Profile not found");
  }
}
