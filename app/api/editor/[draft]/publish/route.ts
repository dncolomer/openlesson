import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { publishActivityEditorDraft } from "@/lib/activity-editor/publish-draft";
import { readLtiLaunchSession } from "@/lib/lti/request-session";

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ draft: string }>;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  const session = await readLtiLaunchSession();
  const { draft } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === "string") fields[key] = value;
  }
  const published = await publishActivityEditorDraft({
    token: draft,
    session,
    body: fields,
  });
  if (!published.ok) return jsonError(published.status, published.message);
  return NextResponse.json({
    status: "complete",
    item: published.item,
    summary_url: published.summaryUrl,
  });
}
