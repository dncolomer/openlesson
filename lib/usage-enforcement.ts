import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProofOfWorkCheckResult } from "@/lib/plans";
import { loadUsageProfile, type UsageProfileRow } from "@/lib/usage-metrics";

/**
 * Credits-only PoW submission allowance.
 * Session credits are debited at verification claim time; PoW uploads during a
 * live session are never blocked by legacy subscription plans.
 */
export async function checkProofOfWorkSubmissionAllowance(
  supabase: SupabaseClient,
  userId: string
): Promise<ProofOfWorkCheckResult & { profile: UsageProfileRow | null }> {
  const { profile, error } = await loadUsageProfile(supabase, userId);
  if (error || !profile) {
    return {
      allowed: false,
      reason: "Profile not found",
      plan: "inactive",
      used: 0,
      limit: null,
      isAdmin: false,
      profile: null,
    };
  }

  return {
    allowed: true,
    plan: "api_metered",
    used: 0,
    limit: null,
    isAdmin: profile.is_admin === true,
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
