import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import { readLtiLaunchSession } from "@/lib/lti/request-session";
import {
  activityEditorBoardPath,
  activityEditorPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";

export const runtime = "nodejs";

export async function POST(_req: NextRequest) {
  const session = await readLtiLaunchSession();
  if (!session?.organizationId) {
    return jsonError(401, "A signed launch or an LTI launch is required to open the editor");
  }
  const minted = await createActivityEditorDraft({
    organizationId: session.organizationId,
    payload: {
      organizationId: session.organizationId,
      theme: session.theme ?? null,
    },
  });
  return NextResponse.json({
    token: minted.token,
    url: activityEditorPath(minted.token),
    boardUrl: activityEditorBoardPath(minted.token),
    referenceUrl: activityEditorReferencePath(minted.token),
  });
}
