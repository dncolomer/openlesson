import {
  flowPowFromStoredProofRow as hydrateFlowPowFromStoredProofRow,
  type StoredProofRow,
} from "@/lib/flow-embedding-pow-hydrate";
import { isCanvasContentPowRow } from "@/lib/work-canvas/flow-canvas-capture";
import { RUNNER_PROMPT_MAX_BYTES } from "./constants";

export type CatalogPowRow = {
  type?: string | null;
  tool_name?: string | null;
  tool_action?: string | null;
  timestamp_ms?: number | null;
  payload?: string | null;
  metadata?: Record<string, unknown> | null;
};

function textOf(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function utf8Slice(value: string, maxBytes: number): string {
  const buf = Buffer.from(value, "utf8");
  if (buf.length <= maxBytes) return value;
  return buf.subarray(0, maxBytes).toString("utf8");
}

/** Compact a stored or live PoW row to the catalog envelope the embeddings host accepts. */
export function toCatalogRow(row: CatalogPowRow, index = 0): CatalogPowRow {
  return {
    type: textOf(row.type) || "tool",
    tool_name: textOf(row.tool_name) || null,
    tool_action: textOf(row.tool_action) || null,
    timestamp_ms: Number.isFinite(Number(row.timestamp_ms)) ? Number(row.timestamp_ms) : index + 1,
    payload: textOf(row.payload) || null,
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? row.metadata
        : null,
  };
}

export function toCatalogRows(rows: readonly CatalogPowRow[] | null | undefined): CatalogPowRow[] {
  const compacted = (rows ?? [])
    .filter((row) => !isCanvasContentPowRow(row))
    .map((row, index) => toCatalogRow(row, index));
  compacted.sort(
    (a, b) =>
      (a.timestamp_ms ?? 0) - (b.timestamp_ms ?? 0) ||
      textOf(a.tool_name).localeCompare(textOf(b.tool_name)),
  );
  return compacted;
}

export function flowPowFromStoredProofRow(
  row: StoredProofRow,
  body?: string | null,
  studyCode?: string | null,
): CatalogPowRow {
  return hydrateFlowPowFromStoredProofRow(row, body, studyCode);
}

export function storedProofToCatalogRow(
  row: StoredProofRow,
  body?: string | null,
  studyCode?: string | null,
  index = 0,
): CatalogPowRow {
  return toCatalogRow(hydrateFlowPowFromStoredProofRow(row, body, studyCode), index);
}

/** Embed-time challenge prompt. Replaces the speech-typed runner/skill source row. */
export function runnerPromptCatalogRow(input: {
  prompt: string;
  metadata?: Record<string, unknown> | null;
}): CatalogPowRow {
  return {
    type: "tool",
    tool_name: "runner",
    tool_action: "prompt",
    timestamp_ms: 1,
    payload: utf8Slice(input.prompt, RUNNER_PROMPT_MAX_BYTES),
    metadata: input.metadata ?? null,
  };
}
