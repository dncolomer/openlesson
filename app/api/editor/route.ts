import { NextResponse } from "next/server";
import { createActivityEditorDraft } from "@/lib/activity-editor/draft-store";
import {
  activityEditorBoardPath,
  activityEditorPath,
  activityEditorReferencePath,
} from "@/lib/activity-editor/paths";

export const runtime = "nodejs";

export async function POST() {
  const minted = await createActivityEditorDraft({});
  return NextResponse.json({
    token: minted.token,
    url: activityEditorPath(minted.token),
    boardUrl: activityEditorBoardPath(minted.token),
    referenceUrl: activityEditorReferencePath(minted.token),
  });
}
