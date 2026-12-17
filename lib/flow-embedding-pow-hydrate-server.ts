/**
 * Server-only: pack stored PoW rows for Path raw.
 * Reads proof_of_work.payload. Null payload degrades to metadata.
 */

import "server-only";
import type { FlowPowRow } from "@/lib/flow-embedding";
import {
  flowPowFromStoredProofRow,
  type StoredProofRow,
} from "@/lib/flow-embedding-pow-hydrate";
import { studyCodeFromMetadata } from "@/lib/study-code";

const HYDRATE_MAX_FILES = 400;

export async function hydrateProofRowsForEmbedding(
  rows: readonly StoredProofRow[],
  studyCode?: string | null,
): Promise<FlowPowRow[]> {
  const limited = rows.slice(0, HYDRATE_MAX_FILES);
  return Promise.all(
    limited.map(async (row) => {
      const rowCode = studyCodeFromMetadata(row.metadata) || studyCode || null;
      try {
        return flowPowFromStoredProofRow(row, null, rowCode);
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
