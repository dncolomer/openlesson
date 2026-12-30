/**
 * Platform-admin: flag an embeddings-service problem public.
 * Uses the platform embeddings key, not an org key.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requirePlatformAdmin } from "@/lib/admin/require-platform-admin";
import { patchFlowcfgProblem } from "@/lib/flowcfg-embeddings-api";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return auth.response;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const problemId = String(body.problem_id ?? body.problemId ?? "").trim();
  const visibility = String(body.visibility ?? "public").trim();
  if (!problemId) return jsonError(400, "problem_id is required");
  if (visibility !== "public" && visibility !== "org" && visibility !== "key") {
    return jsonError(400, "visibility must be public, org, or key");
  }
  try {
    const problem = await patchFlowcfgProblem({
      problemId,
      visibility,
    });
    return NextResponse.json({
      id: problem.id,
      visibility: problem.visibility,
      title: problem.title,
      version: problem.published_version ?? problem.version,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update visibility";
    return jsonError(500, message);
  }
}
