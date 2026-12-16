/**
 * Event vocabulary the embeddings host validates against.
 * Changing PoW kinds or fields requires a new catalog version and a model
 * that accepts it. `pow-v1` matches the events this app collects today.
 */

export {
  BOARD_PROMPT_MAX_BYTES,
  CANVAS_SNAPSHOT_EMBED_BUDGET_BYTES,
  CANVAS_SNAPSHOT_PAYLOAD_MAX_BYTES,
  RUNNER_PROMPT_MAX_BYTES,
} from "./constants";
export {
  POW_CATALOG_REVISION,
  POW_CATALOG_VERSION,
  POW_V1_SNAPSHOT,
  listPowCatalogKinds,
  matchPowCatalogKind,
  type PowCatalogEventKind,
  type PowCatalogSnapshot,
  type PowCatalogVersion,
} from "./snapshot";
export {
  POW_CATALOG_INVALID_CODE,
  POW_CATALOG_INVALID_MESSAGE,
  PowCatalogInvalidError,
  assertPowCatalogIngest,
  catalogProblemsForIngestRow,
  isPowCatalogInvalidError,
  type PowCatalogProblem,
} from "./validate";
export {
  applyCanvasSnapshotEmbedBudget,
  flowPowFromStoredProofRow,
  runnerPromptCatalogRow,
  storedProofToCatalogRow,
  toCatalogRow,
  toCatalogRows,
  type CatalogPowRow,
} from "./adapter";

export const POW_CATALOG_REJECTED_CODE = "pow_catalog_rejected" as const;

/** Logged and returned when the embeddings host refuses the catalog or events. */
export const POW_CATALOG_REJECTED_MESSAGE =
  "The embeddings service refused this proof-of-work catalog. The session record was kept.";

export class PowCatalogRejectedError extends Error {
  readonly status = 422 as const;
  readonly code = POW_CATALOG_REJECTED_CODE;

  constructor(message?: string) {
    super(message?.trim() || POW_CATALOG_REJECTED_MESSAGE);
    this.name = "PowCatalogRejectedError";
  }
}

export function isPowCatalogRejectedError(error: unknown): error is PowCatalogRejectedError {
  return error instanceof PowCatalogRejectedError;
}
