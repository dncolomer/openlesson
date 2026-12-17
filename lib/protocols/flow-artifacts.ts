/**
 * File artifacts linked on knowledge verification protocols.
 * Extracted text lives in protocol_files; the protocol stores name, mime, and row id.
 */

import { isUuid } from "@/lib/domain/types";
import { organizationIdJsonBody } from "@/lib/organization/active-organization-client";

export const FLOW_ARTIFACTS_PATH = "/api/v3/protocols/files";
export const FLOW_ARTIFACT_ACCEPT = ".pdf,.txt,.md,.jpg,.jpeg,.png,.webp";
export const FLOW_ARTIFACT_MAX_BYTES = 10 * 1024 * 1024;
export const FLOW_ARTIFACT_MAX_COUNT = 20;

export const FLOW_ARTIFACT_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

const ALLOWED_ARTIFACT_MIMES = new Set<string>(FLOW_ARTIFACT_ALLOWED_MIME_TYPES);

const ARTIFACT_MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function isFlowArtifactAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_ARTIFACT_MIMES.has(mimeType.trim().toLowerCase());
}

export function normalizeFlowArtifactMime(name: string, mimeType: string): string {
  const mime = String(mimeType || "").trim().toLowerCase();
  if (ALLOWED_ARTIFACT_MIMES.has(mime)) return mime === "image/jpg" ? "image/jpeg" : mime;
  const ext = String(name || "")
    .trim()
    .toLowerCase()
    .split(".")
    .pop();
  return (ext && ARTIFACT_MIME_BY_EXT[ext]) || mime;
}

export type AttachedArtifactFile = {
  name: string;
  mimeType: string;
  data: string;
  size: number;
};

export function parseAttachedArtifactFiles(raw: unknown): AttachedArtifactFile[] {
  if (!Array.isArray(raw)) return [];
  const out: AttachedArtifactFile[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const name = String(rec.name || rec.fileName || rec.file_name || "").trim();
    const data = String(rec.data || rec.base64 || "").replace(/\s+/g, "");
    const mimeType = normalizeFlowArtifactMime(
      name,
      String(rec.mimeType || rec.mime_type || ""),
    );
    if (!name || !data || !isFlowArtifactAllowedMimeType(mimeType)) continue;
    let size = Number(rec.size);
    if (!Number.isFinite(size) || size <= 0) {
      size = Math.ceil((data.length * 3) / 4);
    }
    if (size > FLOW_ARTIFACT_MAX_BYTES) continue;
    out.push({ name, mimeType, data, size });
    if (out.length >= 5) break;
  }
  return out;
}

export type FlowArtifact = {
  name: string;
  mimeType?: string;
  fileId: string;
};

/** Public Protocol API / MCP artifact. `file_id` is a protocol_files row id. */
export type PublicFlowArtifact = {
  name: string;
  file_id: string;
  mime_type?: string;
};

export function isFlowArtifactFileId(value: unknown): value is string {
  return isUuid(value);
}

export function storedFileIdFromRecord(rec: Record<string, unknown>): string {
  return String(rec.file_id ?? rec.fileId ?? "").trim();
}

export function presentPublicFlowArtifact(item: FlowArtifact): PublicFlowArtifact {
  return {
    name: item.name,
    file_id: item.fileId,
    ...(item.mimeType ? { mime_type: item.mimeType } : {}),
  };
}

export function presentPublicFlowArtifacts(
  artifacts: readonly FlowArtifact[] | null | undefined,
): PublicFlowArtifact[] {
  return parseFlowArtifacts(artifacts).map(presentPublicFlowArtifact);
}

export function parseFlowArtifact(raw: unknown): FlowArtifact | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const name = String(rec.name ?? rec.fileName ?? rec.file_name ?? "").trim();
  const fileId = storedFileIdFromRecord(rec);
  if (!name || !isFlowArtifactFileId(fileId)) return null;
  const mimeType = String(rec.mimeType ?? rec.mime_type ?? "").trim();
  return {
    name,
    fileId,
    ...(mimeType ? { mimeType } : {}),
  };
}

export function parseFlowArtifacts(raw: unknown): FlowArtifact[] {
  if (!Array.isArray(raw)) return [];
  const out: FlowArtifact[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const parsed = parseFlowArtifact(item);
    if (!parsed) continue;
    if (seen.has(parsed.fileId)) continue;
    seen.add(parsed.fileId);
    out.push(parsed);
    if (out.length >= FLOW_ARTIFACT_MAX_COUNT) break;
  }
  return out;
}

export function flowArtifactFileIds(artifacts: readonly FlowArtifact[] | null | undefined): string[] {
  return (artifacts ?? [])
    .map((item) => item.fileId)
    .filter((id) => isFlowArtifactFileId(id));
}

export function flowProblemFromUnknown(input: {
  problem?: unknown;
  topic?: unknown;
  goal?: unknown;
}): string {
  return (
    String(input.problem ?? "").trim() ||
    String(input.topic ?? "").trim() ||
    String(input.goal ?? "").trim()
  );
}

/** Public runners still read a question pool; authoring stores one Problem. */
export function flowProblemQuestionPool(problem: string): { id: string; text: string }[] {
  const text = String(problem || "").trim();
  if (!text) return [];
  return [{ id: "q-1", text }];
}

export function serializeFlowArtifacts(artifacts: readonly FlowArtifact[]): Array<{
  name: string;
  mimeType?: string;
  fileId: string;
}> {
  return parseFlowArtifacts(artifacts).map((item) => ({
    name: item.name,
    fileId: item.fileId,
    ...(item.mimeType ? { mimeType: item.mimeType } : {}),
  }));
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function uploadFlowArtifact(input: {
  file: File;
}): Promise<FlowArtifact> {
  const mimeType = normalizeFlowArtifactMime(input.file.name, input.file.type);
  if (!isFlowArtifactAllowedMimeType(mimeType)) {
    throw new Error("That file type is not supported.");
  }
  if (input.file.size > FLOW_ARTIFACT_MAX_BYTES) {
    throw new Error("File is too large (10 MB).");
  }
  const data = await fileToBase64(input.file);
  const res = await fetch(FLOW_ARTIFACTS_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      organizationIdJsonBody({
        fileName: input.file.name,
        mimeType,
        data,
      }),
    ),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = body && typeof body === "object" ? (body as { error?: unknown }).error : null;
    const message =
      typeof err === "string"
        ? err
        : err && typeof err === "object" && typeof (err as { message?: unknown }).message === "string"
          ? String((err as { message: string }).message)
          : "Could not upload file";
    throw new Error(message);
  }
  const parsed = parseFlowArtifact({
    name: (body as { name?: unknown }).name ?? input.file.name,
    mimeType: (body as { mimeType?: unknown }).mimeType ?? mimeType,
    file_id: storedFileIdFromRecord(body as Record<string, unknown>),
  });
  if (!parsed) throw new Error("Upload did not return a file id");
  return parsed;
}
