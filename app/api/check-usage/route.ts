import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireAuthenticatedUser } from "@/lib/api/require-auth";
import { resolveDashboardOrgAccess } from "@/lib/organization/dashboard-organization";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrgUsageSummary } from "@/lib/plans";
import { STARTER_CREDIT_GRANT } from "@/lib/credits/constants";
import { flowSessionCreditCost } from "@/lib/credits/ledger";
import { creditStoreFromClient, loadCreditSummary } from "@/lib/credits/account";
import { orgLlmIsXai } from "@/lib/organization/org-backends";
import { listOrganizationMemberIds } from "@/lib/organization/membership-store";
import {
  countProofOfWorkSubmissions,
  loadUsageProfile,
} from "@/lib/usage-metrics";
import {
  getTeamApiKeyUsage,
  isXaiManagementConfigured,
  type XaiApiKeyUsageResult,
} from "@/lib/xai-management";

export const runtime = "nodejs";

/** POST: No-op for legacy callers. */
export async function POST() {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok) return auth.response;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok) return auth.response;
    const { user, supabase } = auth;

    const { profile, error: profileError } = await loadUsageProfile(supabase, user.id);

    if (profileError || !profile) {
      return NextResponse.json({
        allowed: false,
        reason: "Profile not found. Please complete account setup or contact support.",
        plan: "credits",
        used: 0,
        limit: null,
        isAdmin: false,
        hasPaidAccess: true,
        freeTier: false,
        canUseAgentApi: false,
        creditBalance: 0,
        sessionCreditCost: flowSessionCreditCost(),
        starterCreditGrant: STARTER_CREDIT_GRANT,
        creditGrants: [],
        creditDebits: [],
      });
    }

    const orgAccess = await resolveDashboardOrgAccess({
      req,
      userId: user.id,
      email: user.email,
    });
    if (!orgAccess.ok) return orgAccess.response;
    const organizationId = orgAccess.organizationId;
    const isOrgAdmin = orgAccess.isOrgAdmin;

    const admin = createAdminClient();
    type CheckUsageOrgRow = {
      id: string;
      name?: string;
      kind?: string;
      archived_at?: string | null;
      xai_api_key_id?: string | null;
      xai_api_key_name?: string | null;
      xai_api_key_status?: string | null;
      llm_backend?: string | null;
      llm_provider?: string | null;
      llm_base_url?: string | null;
    };
    let org: CheckUsageOrgRow | null = null;

    if (organizationId) {
      const { data: orgRow } = await admin
        .from("organizations")
        .select(
          "id, name, kind, archived_at, xai_api_key_id, xai_api_key_name, xai_api_key_status, llm_backend, llm_provider, llm_base_url"
        )
        .eq("id", organizationId)
        .maybeSingle();
      org = (orgRow as CheckUsageOrgRow | null) ?? null;
    }

    const personalProofOfWorkCount = await countProofOfWorkSubmissions(supabase, user.id, null);
    let organizationSummary: OrgUsageSummary | null = null;

    if (organizationId) {
      const memberIds = await listOrganizationMemberIds(admin, organizationId);
      const { count: guestCount } = await admin
        .from("organization_guest_users")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("status", "active");

      organizationSummary = {
        id: organizationId,
        name: org?.name || "Organization",
        isOrgAdmin,
        memberCount: memberIds.length,
        guestCount: guestCount ?? 0,
        used: personalProofOfWorkCount,
        limit: null,
      };
    }

    let xaiUsage: (XaiApiKeyUsageResult & {
      apiKeyName: string | null;
      available: boolean;
      error?: string;
    }) | null = null;

    if (
      org?.xai_api_key_status === "ready" &&
      org.xai_api_key_id &&
      isXaiManagementConfigured()
    ) {
      const end = new Date();
      const start = new Date(end.getTime() - 30 * 86400000);
      const queryEnd = new Date(end.getTime() + 1000);

      try {
        const usage = await getTeamApiKeyUsage({
          apiKeyId: org.xai_api_key_id,
          start,
          end: queryEnd,
        });
        xaiUsage = {
          ...usage,
          apiKeyName: org.xai_api_key_name ?? null,
          available: true,
        };
      } catch (err) {
        console.error("check-usage xAI spend query failed:", err);
        xaiUsage = {
          apiKeyId: org.xai_api_key_id,
          apiKeyName: org.xai_api_key_name ?? null,
          periodStart: start.toISOString(),
          periodEnd: end.toISOString(),
          totalUsd: 0,
          lines: [],
          available: false,
          error: err instanceof Error ? err.message : "Failed to load xAI usage",
        };
      }
    }

    const sessionCreditCost = flowSessionCreditCost(undefined, {
      llmIsXai: orgLlmIsXai(org),
    });
    const credits = await loadCreditSummary(creditStoreFromClient(admin), user.id).catch(() => ({
      balance: 0,
      starterGrant: STARTER_CREDIT_GRANT,
      sessionCost: sessionCreditCost,
      grants: [],
      debits: [],
      entries: [],
    }));

    return NextResponse.json({
      allowed: true,
      plan: "credits",
      used: personalProofOfWorkCount,
      limit: null,
      isAdmin: profile.is_admin === true,
      personalUsed: personalProofOfWorkCount,
      organization: organizationSummary,
      billingSource: "credits",
      billingMode: "credits",
      subscriptionStatus: "active",
      periodEnd: null,
      xaiUsage,
      canUseAgentApi: true,
      hasPaidAccess: true,
      freeTier: false,
      creditBalance: credits.balance,
      sessionCreditCost,
      starterCreditGrant: credits.starterGrant,
      creditGrants: credits.grants.map((entry) => ({
        id: entry.id,
        reason: entry.reason,
        amount: entry.amount,
        createdAt: entry.createdAt,
      })),
      creditDebits: credits.debits.map((entry) => ({
        id: entry.id,
        reason: entry.reason,
        amount: entry.amount,
        flowKind: entry.flowKind,
        createdAt: entry.createdAt,
      })),
      proofOfWorkUsed: personalProofOfWorkCount,
      proofOfWorkPersonalUsed: personalProofOfWorkCount,
      proofOfWorkLimit: null,
      canSubmitProofOfWork: true,
    });
  } catch (error) {
    console.error("check-usage error:", error);
    return jsonError(500, "Internal server error");
  }
}
