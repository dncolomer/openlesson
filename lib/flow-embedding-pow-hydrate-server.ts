/**
 * Server-only: pack stored PoW rows for Path raw.
 * Reads proof_of_work.payload. Null payload degrades to metadata. Never fetches xAI Files.
 */

import "server-only";
import type { FlowPowRow } from "@/lib/flow-embedding";
import {
  flowPowFromStoredProofRow,
  payloadColumnToText,
  type StoredProofRow,
} from "@/lib/flow-embedding-pow-hydrate";
import { studyCodeFromMetadata } from "@/lib/study-code";

const HYDRATE_MAX_FILES = 400;

export async function hydrateProofRowsForEmbedding(
  rows: readonly StoredProofRow[],
  getText?: (fileId: string) => Promise<string | null>,
  studyCode?: string | null,
): Promise<FlowPowRow[]> {
  const limited = rows.slice(0, HYDRATE_MAX_FILES);
  return Promise.all(
    limited.map(async (row) => {
      const rowCode = studyCodeFromMetadata(row.metadata) || studyCode || null;
      try {
        const fromColumn = payloadColumnToText(row.payload);
        if (fromColumn != null) {
          return flowPowFromStoredProofRow(row, fromColumn, rowCode);
        }
        let body: string | null = null;
        const id = String(row.xai_file_id || "").trim();
        if (!fromColumn && id && getText) {
          try {
            body = await getText(id);
          } catch {
            body = null;
          }
        }
        return flowPowFromStoredProofRow(row, body, rowCode);
      } catch {
        return flowPowFromStoredProofRow(
          { ...row, payload: null },
          null,
          rowCode,
        );
      }
    }),
  );
}
