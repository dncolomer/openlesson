import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import {
  getActivityEditorDraftByRaw,
  updateActivityEditorDraft,
} from "@/lib/activity-editor/draft-store";
import { loadAuthoredDraftAndVersions, saveAuthoredDraft } from "@/lib/problems/catalog";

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
  const title = String(record.payload.name || "").trim();
  const statement = String(record.payload.problem || "").trim();
  if (title && statement && record.organizationId) {
    try {
      const saved = await saveAuthoredDraft({
        organizationId: record.organizationId,
        embeddingsProblemId: record.payload.embeddingsProblemId || null,
        title,
        statement,
        tags: record.payload.tags,
        startingCanvas: record.payload.board.scene,
        expectedBaseVersion: record.payload.publishedVersion,
        createIfMissing: true,
        externalRef: record.id,
      });
      const { published, draft, versions } = await loadAuthoredDraftAndVersions({
        organizationId: record.organizationId,
        embeddingsProblemId: saved.id,
      });
      record.payload.embeddingsProblemId = saved.id;
      record.payload.publishedVersion = published?.published_version ?? published?.version ?? null;
      record.payload.embeddingsVersion = draft?.draft?.base_version ?? record.payload.publishedVersion;
      record.payload.draftDiffers = Boolean(draft?.draft?.differs_from_published);
      record.payload.versions = versions;
    } catch {
      // Local draft still saved. Host draft waits until an org key is set.
    }
  }
  return NextResponse.json({ draft: record.payload, updatedAt: record.updatedAt });
}
