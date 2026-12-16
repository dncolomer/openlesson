import { matchPowCatalogKind, type PowCatalogEventKind } from "./snapshot";

export const POW_CATALOG_INVALID_CODE = "pow_catalog_invalid" as const;

export const POW_CATALOG_INVALID_MESSAGE = "This event is not in the proof-of-work catalog.";

export type PowCatalogProblem = {
  path: string;
  message: string;
};

export class PowCatalogInvalidError extends Error {
  readonly status = 422 as const;
  readonly code = POW_CATALOG_INVALID_CODE;
  readonly problems: readonly PowCatalogProblem[];

  constructor(problems: readonly PowCatalogProblem[], message?: string) {
    super(message?.trim() || POW_CATALOG_INVALID_MESSAGE);
    this.name = "PowCatalogInvalidError";
    this.problems = problems;
  }
}

export function isPowCatalogInvalidError(error: unknown): error is PowCatalogInvalidError {
  return error instanceof PowCatalogInvalidError;
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function catalogProblemsForIngestRow(
  row: {
    type?: unknown;
    tool_name?: unknown;
    tool_action?: unknown;
  },
  path = "proof_of_work",
): PowCatalogProblem[] {
  const kind = matchPowCatalogKind(row);
  if (!kind) {
    const type = textOf(row.type) || "tool";
    const toolName = textOf(row.tool_name) || "(none)";
    const toolAction = textOf(row.tool_action) || "(none)";
    return [
      {
        path,
        message: `event kind does not match catalog pow-v1: type=${type} tool_name=${toolName} tool_action=${toolAction}.`,
      },
    ];
  }
  return requiredFieldProblems(kind, row, path);
}

function requiredFieldProblems(
  kind: PowCatalogEventKind,
  row: { type?: unknown; tool_name?: unknown; tool_action?: unknown },
  path: string,
): PowCatalogProblem[] {
  const problems: PowCatalogProblem[] = [];
  const record = row as Record<string, unknown>;
  for (const field of kind.required_fields) {
    if (field.name !== "type" && field.name !== "tool_name" && field.name !== "tool_action") {
      continue;
    }
    const value = record[field.name];
    if (value == null || (typeof value === "string" && !value.trim())) {
      problems.push({
        path: `${path}.${field.name}`,
        message: `${kind.kind}: '${field.name}' is required.`,
      });
    }
  }
  return problems;
}

export function assertPowCatalogIngest(row: {
  type?: unknown;
  tool_name?: unknown;
  tool_action?: unknown;
}): PowCatalogEventKind {
  const problems = catalogProblemsForIngestRow(row);
  if (problems.length) {
    throw new PowCatalogInvalidError(problems);
  }
  const kind = matchPowCatalogKind(row);
  if (!kind) {
    throw new PowCatalogInvalidError(catalogProblemsForIngestRow(row));
  }
  return kind;
}
