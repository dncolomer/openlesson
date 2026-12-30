import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { resolveOrgEmbeddingsApiKey } from "@/lib/embeddings/org-keys";
import { listFlowcfgProblems, listFlowcfgTags } from "@/lib/flowcfg-embeddings-api";
import {
  catalogHostProblemsForPicker,
  catalogProtocolsForOrganization,
} from "@/lib/lti/catalog";
import { requireAuthenticatedUser } from "@/lib/api/require-auth";
import { readLtiInstructorSession } from "@/lib/lti/request-session";
import { organizationAdminUserId, organizationMemberIds } from "@/lib/lti/store";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { listVerificationFlowsForOwnerUserId } from "@/lib/protocols/verification-flow-repository";

export const runtime = "nodejs";

async function protocolsForOwners(ownerIds: readonly string[], organizationId: string) {
  const collected: VerificationFlow[] = [];
  for (const ownerId of ownerIds) {
    collected.push(...(await listVerificationFlowsForOwnerUserId(ownerId)));
  }
  return catalogProtocolsForOrganization(collected, organizationId);
}

async function signedOrganizationId(): Promise<string | null> {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return null;
  const { data } = await auth.supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", auth.user.id)
    .maybeSingle();
  const id = String((data as { organization_id?: unknown } | null)?.organization_id || "").trim();
  return id || null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await readLtiInstructorSession(req);
    const organizationId = session?.instructor
      ? session.organizationId
      : await signedOrganizationId();
    if (!organizationId) return jsonError(403, "Instructor launch required");
    const members = await organizationMemberIds(organizationId);
    const adminId = await organizationAdminUserId(organizationId);
    const ownerIds = members.length ? members : adminId ? [adminId] : [];
    const protocols = await protocolsForOwners(ownerIds, organizationId);
    const apiKey = await resolveOrgEmbeddingsApiKey(organizationId);
    const url = new URL(req.url);
    const q = url.searchParams.get("q") || "";
    const tags = String(url.searchParams.get("tags") || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const listed = await listFlowcfgProblems({
      apiKey: apiKey || undefined,
      q,
      tags,
    });
    const catalogProblems = catalogHostProblemsForPicker(listed);
    const tagsList = await listFlowcfgTags({ apiKey: apiKey || undefined });
    return NextResponse.json({
      protocols,
      catalogProblems,
      tags: tagsList,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load LTI catalog";
    return jsonError(500, message);
  }
}
