/**
 * Event vocabulary the embeddings host validates against.
 * Changing PoW kinds or fields requires a new catalog version and a model
 * that accepts it. `pow-v1` matches the events this app collects today.
 */

export const POW_CATALOG_VERSION = "pow-v1" as const;
export type PowCatalogVersion = typeof POW_CATALOG_VERSION;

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
