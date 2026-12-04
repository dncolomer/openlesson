/**
 * Server-only: read stored PoW blobs when packing Path raw.
 * Kept off client graphs (node:fs/promises must not enter the browser bundle).
 */

import "server-only";
import { getBlobStore } from "@/lib/ai/blob-store";
import type { FlowPowRow } from "@/lib/flow-embedding";
import {
  flowPowFromStoredProofRow,
  type StoredProofRow,
} from "@/lib/flow-embedding-pow-hydrate";
import { studyCodeFromMetadata } from "@/lib/study-code";

const HYDRATE_MAX_FILES = 400;
const HYDRATE_MAX_BYTES = 400_000;

export async function hydrateProofRowsForEmbedding(
  rows: readonly StoredProofRow[],
  getText?: (fileId: string) => Promise<string | null>,
  studyCode?: string | null,
): Promise<FlowPowRow[]> {
  const read =
    getText ??
    (async (fileId: string) => {
      const store = getBlobStore();
      const file = await store.get(fileId);
      if (!file?.bytes?.length || file.bytes.length > HYDRATE_MAX_BYTES) return null;
      return new TextDecoder().decode(file.bytes);
    });
  const limited = rows.slice(0, HYDRATE_MAX_FILES);
  return Promise.all(
    limited.map(async (row) => {
      const id = String(row.xai_file_id || "").trim();
      let body: string | null = null;
      if (id) {
        try {
          body = await read(id);
        } catch {
          body = null;
        }
      }
      const rowCode = studyCodeFromMetadata(row.metadata) || studyCode || null;
      return flowPowFromStoredProofRow(row, body, rowCode);
    }),
  );
}
