// ============================================
// Uncertain Systems Proof-of-Work API - Scope Management
// PATCH /api/dashboard/api-keys/:id/scopes → Update
// ============================================

import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/api/parse-body";
import { updateApiKeyScopesBodySchema } from "@/lib/schemas/api-keys";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/domain/types";
import { errorResponse } from "@/lib/pow-api/auth";
import { resolveDashboardOrganizationId } from "@/lib/organization/dashboard-organization";
import { parseRequestedApiKeyScopes } from "@/lib/pow-api/scopes";
import type { ApiKeyScope } from "@/lib/pow-api/types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse(401, "unauthorized", "Authentication required");
    }

    const org = await resolveDashboardOrganizationId({
      req,
      userId: user.id,
      email: user.email,
    });
    if (!org.ok) return org.response;

    if (!isUuid(id)) {
      return errorResponse(400, "validation_error", "Invalid key ID format");
    }

    const parsedBody = await parseJsonBody(req, updateApiKeyScopesBodySchema, { allowEmpty: true });
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;
    const parsedScopes = parseRequestedApiKeyScopes(body.scopes);
    if (!parsedScopes.ok) {
      return errorResponse(400, "validation_error", parsedScopes.message);
    }
    const validatedScopes: ApiKeyScope[] = parsedScopes.scopes;

    // ── Verify key ownership and active status ──────────────────
    const { data: existing, error: lookupError } = await supabase
      .from("agent_api_keys")
      .select("id, is_active, organization_id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (lookupError || !existing) {
      return errorResponse(404, "not_found", "API key not found");
    }
    const keyOrg = typeof existing.organization_id === "string" ? existing.organization_id.trim() : "";
    if (org.organizationId && keyOrg && keyOrg !== org.organizationId) {
      return errorResponse(404, "not_found", "API key not found");
    }

    if (!existing.is_active) {
      return errorResponse(400, "validation_error", "Cannot update scopes on a revoked key");
    }

    // ── Update scopes via service role (client UPDATE removed) ──
    const admin = createAdminClient();

    const { data: updated, error: updateError } = await admin
      .from("agent_api_keys")
      .update({ scopes: validatedScopes })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, scopes")
      .single();

    if (updateError || !updated) {
      console.error("[v2/keys/scopes] Update error:", updateError);
      return errorResponse(500, "internal_error", "Failed to update scopes");
    }

    return NextResponse.json({
      key: {
        id: updated.id,
        scopes: updated.scopes,
      },
    });
  } catch (err) {
    console.error("[v2/keys/scopes] Unexpected error:", err);
    return errorResponse(500, "internal_error", "Internal server error");
  }
}
