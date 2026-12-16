import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkProofOfWorkSchema,
  MAX_WORKSPACE_PROOF_OF_WORK_BYTES,
  parseProofOfWorkPayload,
  PROOF_OF_WORK_SELECT,
  PROOF_OF_WORK_SELECT_WITH_PAYLOAD,
} from "@/lib/pow-api/proof-of-work";
import {
  flowPowFromStoredProofRow,
  payloadColumnToText,
} from "@/lib/flow-embedding-pow-hydrate";
import { hydrateProofRowsForEmbedding } from "@/lib/flow-embedding-pow-hydrate-server";
import { presentStoredRecord } from "@/lib/behavior-record";

const ROOT = join(__dirname, "../..");

describe("proof-of-work payload (A3 / M1)", () => {
  it("accepts text and JSON under 256 KB and refuses binary types", () => {
    const json = Buffer.from(JSON.stringify({ prompt: "hello" })).toString("base64");
    const ok = checkProofOfWorkSchema({
      type: "tool",
      mime_type: "application/json",
      data: json,
    });
    expect(ok.ok).toBe(true);

    const text = Buffer.from("plain note").toString("base64");
    expect(
      checkProofOfWorkSchema({ type: "tool", mime_type: "text/plain", data: text }).ok,
    ).toBe(true);

    const png = checkProofOfWorkSchema({
      type: "screen",
      mime_type: "image/png",
      data: Buffer.from("x").toString("base64"),
    });
    expect(png.ok).toBe(false);
    if (!png.ok) expect(png.code).toBe("unknown_type");

    const video = checkProofOfWorkSchema({
      type: "tool",
      mime_type: "video/webm",
      data: Buffer.from("x").toString("base64"),
    });
    expect(video.ok).toBe(false);
    if (!video.ok) expect(video.code).toBe("mime_not_allowed");

    const huge = Buffer.alloc(MAX_WORKSPACE_PROOF_OF_WORK_BYTES + 1, 97).toString("base64");
    const tooBig = checkProofOfWorkSchema({
      type: "tool",
      mime_type: "text/plain",
      data: huge,
    });
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.code).toBe("too_large");
  });

  it("parses JSON, JSONL, and plain text into jsonb without throwing", () => {
    expect(parseProofOfWorkPayload("application/json", Buffer.from('{"a":1}'))).toEqual({ a: 1 });
    expect(parseProofOfWorkPayload("application/json", Buffer.from('{"a":1}\n{"b":2}\n'))).toEqual([
      { a: 1 },
      { b: 2 },
    ]);
    expect(parseProofOfWorkPayload("application/json", Buffer.from("not-json"))).toBe("not-json");
    expect(parseProofOfWorkPayload("text/plain", Buffer.from("hello"))).toBe("hello");
  });

  it("list select omits payload; hydrate select includes it", () => {
    expect(PROOF_OF_WORK_SELECT).not.toMatch(/(^|,\s*)payload(,|$)/);
    expect(PROOF_OF_WORK_SELECT_WITH_PAYLOAD).toMatch(/payload/);
  });

  it("reads payload jsonb and degrades null payload to metadata without throwing", () => {
    const withPayload = flowPowFromStoredProofRow({
      proof_of_work_type: "tool",
      tool_name: "canvas",
      tool_action: "board_prompt",
      timestamp_ms: 10,
      metadata: { schema: "canvas-mermaid-v1" },
      payload: { text: "from-payload" },
    });
    expect(withPayload.payload).toContain("from-payload");
    expect(withPayload.raw_payload).toEqual({ text: "from-payload" });

    const nullPayload = flowPowFromStoredProofRow({
      proof_of_work_type: "tool",
      tool_name: "canvas",
      tool_action: "board_prompt",
      timestamp_ms: 11,
      metadata: { prompt: "meta-only" },
      payload: null,
    });
    expect(nullPayload.payload).toBe("meta-only");

    expect(payloadColumnToText(undefined)).toBeNull();
    expect(payloadColumnToText({ ok: true })).toBe('{"ok":true}');
  });

  it("hydrate never fetches blobs when payload is present or null", async () => {
    const rows = await hydrateProofRowsForEmbedding([
      {
        proof_of_work_type: "tool",
        tool_name: "speech-segment",
        payload: { transcript: "inline" },
        metadata: {},
        xai_file_id: "file-should-not-load",
      },
      {
        proof_of_work_type: "tool",
        tool_name: "canvas",
        tool_action: "board_prompt",
        payload: null,
        metadata: { prompt: "degraded" },
        xai_file_id: "file-legacy",
      },
    ]);
    expect(rows[0]?.payload).toContain("inline");
    expect(rows[1]?.payload).toBe("degraded");
  });

  it("stored record presenter hydrates from raw_payload without a file id", () => {
    const view = presentStoredRecord({
      rows: [
        {
          type: "tool",
          tool_name: "canvas",
          tool_action: "draw_text",
          timestamp_ms: 1,
          raw_payload: { text: "box" },
          mime_type: "application/json",
        },
      ],
    });
    expect(view.files[0]?.hydrated).toBe(true);
    expect(view.files[0]?.href).toBeNull();
  });

  it("upload path stores payload in Postgres and protocol files still use BlobStore", () => {
    const upload = readFileSync(join(ROOT, "lib/pow-api/upload-proof-of-work.ts"), "utf8");
    expect(upload).toContain("parseProofOfWorkPayload");
    expect(upload).toContain("payload,");
    expect(upload).not.toContain("uploadOrgScopedXaiFile");
    expect(upload).not.toContain("deleteFileFromXAI");
    const protocol = readFileSync(join(ROOT, "lib/protocols/flow-artifact-upload.ts"), "utf8");
    expect(protocol).toContain("uploadOrgScopedXaiFile");
    const persist = readFileSync(join(ROOT, "lib/regions/region-simulation-persist.ts"), "utf8");
    expect(persist).not.toContain("getBlobStore");
    expect(persist).toContain("payload,");
  });
});
