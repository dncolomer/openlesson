import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import {
  getActivityEditorDraftByRaw,
  updateActivityEditorDraft,
} from "@/lib/activity-editor/draft-store";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ draft: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteProps) {
  const { draft: token } = await params;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) return jsonError(404, "Editor draft not found", "not_found");
  return NextResponse.json({ draft: record.payload, updatedAt: record.updatedAt });
}

export async function PATCH(req: NextRequest, { params }: RouteProps) {
  const { draft: token } = await params;
  const patch = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const record = await updateActivityEditorDraft({ token, patch });
  if (!record) return jsonError(404, "Editor draft not found", "not_found");
  return NextResponse.json({ draft: record.payload, updatedAt: record.updatedAt });
}
