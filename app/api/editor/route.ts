import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { mintActivityEditorDraftForSession } from "@/lib/activity-editor/open-draft";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await readLtiLaunchSession();
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const minted = await mintActivityEditorDraftForSession({
    session,
    activityId: String(body.activity_id || body.activityId || "").trim() || null,
    publicToken: String(body.public_token || body.publicToken || "").trim() || null,
  });
  if (!minted.ok) return jsonError(minted.status, minted.message);
  return NextResponse.json({
    token: minted.token,
    url: minted.url,
    boardUrl: minted.boardUrl,
    referenceUrl: minted.referenceUrl,
  });
}
