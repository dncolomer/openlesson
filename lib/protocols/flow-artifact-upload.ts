/**
 * Org-scoped upload for Protocol Challenge context (dashboard + public agent).
 * Extracted text is stored in protocol_files; the protocol stores name, mime, and row id.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { extractDocumentText } from "@/lib/ai/extract-document-text";
import { createAdminClient } from "@/lib/supabase/admin";
import { organizationIdForUser } from "@/lib/organization/org-ids";
import {
  FLOW_ARTIFACT_MAX_BYTES,
  isFlowArtifactAllowedMimeType,
  isFlowArtifactFileId,
  normalizeFlowArtifactMime,
  parseAttachedArtifactFiles,
  parseFlowArtifacts,
  type FlowArtifact,
} from "@/lib/protocols/flow-artifacts";

function estimatedBase64Bytes(data: string): number {
  return Math.ceil((String(data || "").replace(/\s+/g, "").length * 3) / 4);
}

export type UploadFlowArtifactInput = {
  fileName: string;
  mimeType?: string;
  data: string;
  userId: string;
  supabase?: SupabaseClient;
};

export async function uploadFlowArtifactBytes(
  input: UploadFlowArtifactInput,
): Promise<FlowArtifact> {
  const fileName = String(input.fileName || "").trim();
  const data = String(input.data || "").replace(/\s+/g, "");
  if (!fileName || !data) {
    throw new Error("fileName and data are required");
  }
  const mimeType = normalizeFlowArtifactMime(fileName, String(input.mimeType || ""));
  if (!isFlowArtifactAllowedMimeType(mimeType)) {
    throw new Error("That file type is not supported.");
  }
  if (estimatedBase64Bytes(data) > FLOW_ARTIFACT_MAX_BYTES) {
    throw new Error("File is too large (10 MB).");
  }
  const supabase = input.supabase ?? createAdminClient();
  const organizationId = await organizationIdForUser(supabase, input.userId);
  const bytes = Buffer.from(data, "base64");
  const bodyText =
    extractDocumentText({
      name: fileName,
      mimeType,
      bytes,
    }) || "";

  const { data: row, error } = await supabase
    .from("protocol_files")
    .insert({
      organization_id: organizationId,
      owner_user_id: input.userId,
      name: fileName,
      mime_type: mimeType,
      body_text: bodyText,
    })
    .select("id, name, mime_type")
    .single();
  if (error || !row?.id) {
    throw new Error("Could not store protocol file");
  }
  return {
    name: String(row.name || fileName),
    fileId: String(row.id),
    mimeType: String(row.mime_type || mimeType),
  };
}

/** Upload inline `{ name, mime_type, data }` items and merge with existing pointers. */
export async function resolveFlowArtifactsFromBody(input: {
  artifacts?: unknown;
  files?: unknown;
  userId: string;
  supabase?: SupabaseClient;
}): Promise<FlowArtifact[]> {
  const pointers = parseFlowArtifacts(input.artifacts);
  const inline = parseAttachedArtifactFiles(
    input.files !== undefined ? input.files : input.artifacts,
  );
  const uploaded: FlowArtifact[] = [];
  for (const file of inline) {
    uploaded.push(
      await uploadFlowArtifactBytes({
        fileName: file.name,
        mimeType: file.mimeType,
        data: file.data,
        userId: input.userId,
        supabase: input.supabase,
      }),
    );
  }
  const seen = new Set(pointers.map((item) => item.fileId));
  const merged = [...pointers];
  for (const item of uploaded) {
    if (seen.has(item.fileId)) continue;
    seen.add(item.fileId);
    merged.push(item);
  }
  return merged;
}

export async function loadProtocolFileTexts(
  fileIds: readonly string[],
  supabase?: SupabaseClient,
): Promise<Map<string, string>> {
  const ids = [...new Set(fileIds.filter(isFlowArtifactFileId))];
  const texts = new Map<string, string>();
  if (!ids.length) return texts;
  const client = supabase ?? createAdminClient();
  const { data, error } = await client
    .from("protocol_files")
    .select("id, name, mime_type, body_text")
    .in("id", ids);
  if (error || !data) return texts;
  for (const row of data) {
    const id = String(row.id || "").trim();
    if (!id) continue;
    const name = String(row.name || id);
    const mime = String(row.mime_type || "");
    const body = String(row.body_text || "").trim();
    texts.set(
      id,
      body ? `--- ${name} (${mime}) ---\n${body}` : `--- ${name} (${mime}) ---\n[unreadable]`,
    );
  }
  return texts;
}
