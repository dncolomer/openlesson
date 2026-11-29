/**
 * LTI proxy for a proof-of-work BlobStore file shown in Stored record.
 * Person audio/video is refused. Image and JSON bytes stream through.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import {
  getOrgScopedFileContentResponse,
  organizationIdFromSession,
} from "@/lib/organization/org-xai-files";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  try {
    const auth = await requireLtiOrgOwner();
    if ("error" in auth) return auth.error;

    const fileId = (req.nextUrl.searchParams.get("fileId") || "").trim();
    if (!fileId) return jsonError(400, "fileId required");

    const admin = createAdminClient();
    const { data: row } = await admin
      .from("proof_of_work")
      .select("session_id, user_id, organization_id, mime_type, proof_of_work_type")
      .eq("xai_file_id", fileId)
      .limit(1)
      .maybeSingle();
    if (!row) return jsonError(404, "File not found");

    const mime =
      typeof row.mime_type === "string" ? row.mime_type.split(";")[0].trim().toLowerCase() : "";
    const storedType = typeof row.proof_of_work_type === "string" ? row.proof_of_work_type : "";
    if (storedType === "video" || mime.startsWith("audio/") || mime.startsWith("video/")) {
      return jsonError(404, "File not found");
    }

    const rowOrg = String(row.organization_id || "").trim();
    let allowed = Boolean(auth.organizationId && rowOrg && rowOrg === auth.organizationId);
    if (!allowed && row.session_id) {
      const { data: owned } = await admin
        .from("session_embeddings")
        .select("id")
        .eq("owner_user_id", auth.ownerUserId)
        .eq("run_id", row.session_id)
        .limit(1);
      allowed = Boolean(owned?.length);
    }
    if (!allowed) return jsonError(403, "Forbidden");

    const organizationId =
      auth.organizationId ||
      rowOrg ||
      (await organizationIdFromSession(
        admin,
        typeof row.session_id === "string" ? row.session_id : null,
      ));
    const upstream = await getOrgScopedFileContentResponse(fileId, organizationId);
    if (mime && !upstream.headers.get("content-type")) {
      const headers = new Headers(upstream.headers);
      headers.set("content-type", mime);
      return new NextResponse(upstream.body, { status: upstream.status, headers });
    }
    return upstream;
  } catch {
    return jsonError(500, "Could not load stored file");
  }
}
