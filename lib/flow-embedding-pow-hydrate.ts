/**
 * Pack stored proof-of-work into Path raw the same way simulated runs do:
 * `payload` is the written work, not a blob file name.
 */

import type { FlowPowRow } from "@/lib/flow-embedding";
import { withStudyCodeMetadata } from "@/lib/study-code";

const FILE_NAME_RE = /\.(json|jsonl|md|txt|png|bin|webp)$/i;
const FILE_NAME_PREFIX_RE = /^(ile-canvas-|tap-canvas-|tap-speech-|tap-idle-|tap-transcript-|canvas-document-)/i;

export function looksLikeStoredFileName(value: unknown): boolean {
  const text = String(value ?? "").trim();
  if (!text) return false;
  if (text.includes("\n") || text.length > 180) return false;
  return FILE_NAME_RE.test(text) || FILE_NAME_PREFIX_RE.test(text);
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function joinTexts(values: unknown): string {
  if (!Array.isArray(values)) return "";
  return values.map((item) => textOf(item)).filter(Boolean).join("\n");
}

/** Pull learner-written strings out of a stored JSON body or metadata bag. */
export function writtenWorkFromUnknown(value: unknown, depth = 0): string {
  if (depth > 5 || value == null) return "";
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || looksLikeStoredFileName(text)) return "";
    if ((text.startsWith("{") || text.startsWith("[")) && text.length > 1) {
      try {
        return writtenWorkFromUnknown(JSON.parse(text) as unknown, depth + 1);
      } catch {
        return text.replace(/\s+/g, " ").trim();
      }
    }
    return text.replace(/\s+/g, " ").trim();
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => writtenWorkFromUnknown(item, depth + 1))
      .filter(Boolean)
      .join("\n");
  }
  const record = asRecord(value);
  if (!record) return "";
  const keys = [
    "payload",
    "text",
    "prompt",
    "transcript_snapshot",
    "transcript",
    "dictation",
    "speech",
    "original_text",
    "learner_thought",
    "helios_reply",
  ] as const;
  for (const key of keys) {
    if (!(key in record)) continue;
    const found = writtenWorkFromUnknown(record[key], depth + 1);
    if (found) return found;
  }
  const joined = joinTexts(record.texts);
  if (joined) return joined;
  if (record.metadata) {
    const nested = writtenWorkFromUnknown(record.metadata, depth + 1);
    if (nested) return nested;
  }
  return "";
}

export function embeddingPayloadFromStoredProof(input: {
  fileName?: string | null;
  body?: string | null;
  metadata?: Record<string, unknown> | null;
}): string | null {
  const fromMeta = writtenWorkFromUnknown(input.metadata);
  if (fromMeta) return fromMeta;
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body) {
    const fromBody = writtenWorkFromUnknown(body);
    if (fromBody) return fromBody;
    if (!looksLikeStoredFileName(body)) return body;
  }
  const name = textOf(input.fileName);
  if (name && !looksLikeStoredFileName(name)) return name;
  return null;
}

export type StoredProofRow = {
  proof_of_work_type?: string | null;
  type?: string | null;
  tool_name?: string | null;
  tool_action?: string | null;
  timestamp_ms?: number | null;
  metadata?: unknown;
  file_name?: string | null;
  xai_file_id?: string | null;
  mime_type?: string | null;
  file_size?: number | null;
  payload?: unknown;
};

/** Turn proof_of_work.payload jsonb into text. Null/invalid degrades to null. Never throws. */
export function payloadColumnToText(value: unknown): string | null {
  try {
    if (value == null) return null;
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return JSON.stringify(value);
  } catch {
    return null;
  }
}

function metadataOf(row: StoredProofRow): Record<string, unknown> | null {
  return asRecord(row.metadata);
}

export function flowPowFromStoredProofRow(
  row: StoredProofRow,
  body?: string | null,
  studyCode?: string | null,
): FlowPowRow {
  try {
    const metadata = metadataOf(row);
    const stamped = studyCode ? withStudyCodeMetadata(metadata ?? {}, studyCode) : metadata;
    const fileSize = Number(row.file_size);
    const fromColumn = payloadColumnToText(row.payload);
    const resolvedBody = fromColumn ?? (typeof body === "string" ? body : null);
    return {
      type: textOf(row.proof_of_work_type || row.type) || "tool",
      tool_name: textOf(row.tool_name) || null,
      tool_action: textOf(row.tool_action) || null,
      timestamp_ms: Number.isFinite(Number(row.timestamp_ms)) ? Number(row.timestamp_ms) : null,
      payload: embeddingPayloadFromStoredProof({
        fileName: row.file_name,
        body: resolvedBody,
        metadata: stamped,
      }),
      raw_payload: row.payload ?? null,
      metadata: stamped,
      xai_file_id: textOf(row.xai_file_id) || null,
      mime_type: textOf(row.mime_type) || null,
      file_size: Number.isFinite(fileSize) ? fileSize : null,
    };
  } catch {
    const metadata = metadataOf(row);
    return {
      type: textOf(row.proof_of_work_type || row.type) || "tool",
      tool_name: textOf(row.tool_name) || null,
      tool_action: textOf(row.tool_action) || null,
      timestamp_ms: Number.isFinite(Number(row.timestamp_ms)) ? Number(row.timestamp_ms) : null,
      payload: embeddingPayloadFromStoredProof({
        fileName: row.file_name,
        body: null,
        metadata,
      }),
      raw_payload: null,
      metadata,
      xai_file_id: textOf(row.xai_file_id) || null,
      mime_type: textOf(row.mime_type) || null,
      file_size: null,
    };
  }
}
