/**
 * LTI proxy for a leftover proof-of-work BlobStore file, or inline payload jsonb.
 * Person audio/video is refused. New rows are served from proof_of_work.payload.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireLtiOrgOwner } from "@/lib/lti/launch-auth";
import { payloadColumnToText } from "@/lib/flow-embedding-pow-hydrate";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  try {
    const auth = await requireLtiOrgOwner();
    if ("error" in auth) return auth.error;

    const fileId = (req.nextUrl.searchParams.get("fileId") || "").trim();
    const rowId = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!fileId && !rowId) return jsonError(400, "fileId required");

    const admin = createAdminClient();
    let query = admin
      .from("proof_of_work")
      .select("id, session_id, user_id, organization_id, mime_type, proof_of_work_type, payload, xai_file_id")
      .limit(1);
    if (rowId) query = query.eq("id", rowId);
    else query = query.eq("xai_file_id", fileId);
    const { data: row } = await query.maybeSingle();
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

    const body = payloadColumnToText(row.payload);
    if (body == null) return jsonError(404, "File not found");
    return new NextResponse(body, {
      status: 200,
      headers: {
        "content-type": mime && mime.startsWith("text/") ? mime : "application/json; charset=utf-8",
      },
    });
  } catch {
    return jsonError(500, "Could not load stored file");
  }
}
