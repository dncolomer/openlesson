/**
 * Credits-only entitlement: every authenticated user can mint and use Flow API keys.
 */
export function dashboardUsesAgenticKeys(_opts?: {
  usagePlan?: string | null;
  canUseAgentApi?: boolean | null;
  usageIsAdmin?: boolean | null;
  userIsAdmin?: boolean | null;
  userPlan?: string | null;
}): boolean {
  return true;
}
