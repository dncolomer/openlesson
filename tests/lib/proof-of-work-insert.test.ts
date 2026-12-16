import { describe, expect, it } from "vitest";
import {
  insertWorkspaceProofOfWorkRow,
  isMissingPowCatalogColumnError,
  POW_MODEL_VERSION,
} from "@/lib/pow-api/proof-of-work";
import { POW_CATALOG_VERSION } from "@/lib/pow-catalog";

const MISSING_CATALOG_ERROR = {
  code: "PGRST204",
  message: "Could not find the 'pow_catalog_version' column of 'proof_of_work' in the schema cache",
};

function mockInsertClient(
  handler: (
    payload: Record<string, unknown>,
    select: string,
  ) => Promise<{ data: Record<string, unknown> | null; error: { code?: string; message?: string } | null }>,
) {
  return {
    from() {
      return {
        insert(payload: Record<string, unknown>) {
          return {
            select(columns: string) {
              return {
                single() {
                  return handler(payload, columns);
                },
              };
            },
          };
        },
      };
    },
  } as never;
}

const basePayload = {
  session_id: "b8a8f668-7f69-4e91-b01f-7bec372ff316",
  proof_of_work_type: "tool",
  pow_model_version: POW_MODEL_VERSION,
  file_name: "tap-canvas.json",
  mime_type: "application/json",
  file_size: 12,
  xai_file_id: null,
  payload: { text: "hello" },
  timestamp_ms: 1,
  chunk_index: 0,
  metadata: {},
  tool_name: "canvas",
  tool_action: "canvas_draw",
};

describe("isMissingPowCatalogColumnError", () => {
  it("matches the live PostgREST schema-cache miss", () => {
    expect(isMissingPowCatalogColumnError(MISSING_CATALOG_ERROR)).toBe(true);
    expect(isMissingPowCatalogColumnError({ code: "PGRST204", message: "other_column" })).toBe(false);
    expect(isMissingPowCatalogColumnError({ message: "pow_catalog_version" })).toBe(false);
    expect(isMissingPowCatalogColumnError(null)).toBe(false);
  });
});

describe("insertWorkspaceProofOfWorkRow", () => {
  it("stamps pow_catalog_version on a successful insert", async () => {
    const client = mockInsertClient(async (payload) => ({
      data: { id: "row-1", ...payload },
      error: null,
    }));
    const { row, error } = await insertWorkspaceProofOfWorkRow(client, basePayload);
    expect(error).toBeNull();
    expect(row?.pow_catalog_version).toBe(POW_CATALOG_VERSION);
  });

  it("selects omit payload by default", async () => {
    let selectCols = "";
    const client = mockInsertClient(async (_payload, select) => {
      selectCols = select;
      return { data: { id: "row-select", ..._payload }, error: null };
    });
    await insertWorkspaceProofOfWorkRow(client, basePayload);
    expect(selectCols).toContain("xai_file_id");
    expect(selectCols).not.toMatch(/(^|,\s*)payload(,|$)/);
  });

  it("retries without pow_catalog_version when the production column is missing", async () => {
    const inserts: Array<{ payload: Record<string, unknown>; select: string }> = [];
    const client = mockInsertClient(async (payload, select) => {
      inserts.push({ payload, select });
      if ("pow_catalog_version" in payload || select.includes("pow_catalog_version")) {
        return { data: null, error: MISSING_CATALOG_ERROR };
      }
      return { data: { id: "row-2", ...payload }, error: null };
    });
    const { row, error } = await insertWorkspaceProofOfWorkRow(client, basePayload);
    expect(error).toBeNull();
    expect(inserts).toHaveLength(2);
    expect(inserts[0]?.payload.pow_catalog_version).toBe(POW_CATALOG_VERSION);
    expect(inserts[1]?.payload).not.toHaveProperty("pow_catalog_version");
    expect(inserts[1]?.select).not.toContain("pow_catalog_version");
    expect(row?.id).toBe("row-2");
    expect(row?.pow_catalog_version).toBe(POW_CATALOG_VERSION);
  });

  it("does not retry for other insert errors", async () => {
    let calls = 0;
    const client = mockInsertClient(async () => {
      calls += 1;
      return { data: null, error: { code: "42501", message: "permission denied" } };
    });
    const { row, error } = await insertWorkspaceProofOfWorkRow(client, basePayload);
    expect(calls).toBe(1);
    expect(row).toBeNull();
    expect(error?.message).toBe("permission denied");
  });
});
