import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { POW_CATALOG_VERSION } from "@/lib/pow-catalog";

import { FLOW_EMBEDDING_DIM } from "@/lib/flow-embedding";
import { encodeFlowEmbedding } from "@/lib/flow-embedding-encode";
import {
  buildSessionCorpusRecord,
  reembedSessionCorpus,
} from "@/lib/session-corpus";
import { normalizeSessionBranchModel } from "@/lib/session-branch-model";

function fixtureModel() {
  const model = normalizeSessionBranchModel(
    {
      premise: "A priced field.",
      question: "What is still open?",
      territory: "A priced field.",
      observation: "The field is open.",
      regions: [
        {
          title: "Region",
          question: "What is Region 0?",
          territory: "Region of the field.",
          observation: "Region is open.",
          edgePrice: 10,
        },
        {
          title: "Region 1",
          question: "What is Region 1?",
          territory: "Region of the field.",
          observation: "Region is open.",
          edgePrice: 80,
        },
      ],
    },
    "Priced",
  );
  if (!model) throw new Error("fixture tree was refused");
  return model;
}

describe("session corpus re-embed", () => {
  it("rebuilds the Path vector from proof of work and the field model, not from a stored vector", async () => {
    const model = fixtureModel();
    const original = await encodeFlowEmbedding({
      flowKind: "verify",
      model,
      sequence: ["r1"],
      pow: [
        {
          type: "tool",
          tool_name: "speech-segment",
          tool_action: "speech_stop",
          timestamp_ms: 1,
          payload: "delta at each step",
          metadata: { transcript_snapshot: "delta at each step" },
          xai_file_id: "file_11111111-1111-1111-1111-111111111111",
        },
      ],
    });
    const corpus = buildSessionCorpusRecord({
      sessionId: "sess-1",
      kind: "verify",
      fieldModel: model,
      result: {
        kind: "verify",
        projectedPolicy: { sequence: ["r1"], steps: 1, excess: 0, distance: 0 },
        knowledgeRegionId: null,
      },
      proofOfWork: [
        {
          id: "pow-1",
          type: "tool",
          toolName: "speech-segment",
          toolAction: "speech_stop",
          mimeType: "application/json",
          fileName: "speech.json",
          xaiFileId: "file_11111111-1111-1111-1111-111111111111",
          timestampMs: 1,
          metadata: { transcript_snapshot: "delta at each step" },
          payload: "delta at each step",
        },
      ],
    });
    expect(corpus.xaiFileIds).toEqual(["file_11111111-1111-1111-1111-111111111111"]);
    const rebuilt = await reembedSessionCorpus(corpus, "verify");
    expect(rebuilt.vector).toHaveLength(FLOW_EMBEDDING_DIM);
    expect(rebuilt.vector).toEqual(original.vector);
    expect(rebuilt.vector_path_text).toEqual(original.vector_path_text);
  });

  it("re-embed POSTs pow_catalog_version with the Path request", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const model = fixtureModel();
    await reembedSessionCorpus(
      buildSessionCorpusRecord({
        sessionId: "sess-catalog",
        kind: "verify",
        fieldModel: model,
        result: {
          kind: "verify",
          projectedPolicy: { sequence: ["r1"], steps: 1, excess: 0, distance: 0 },
        },
        proofOfWork: [],
      }),
    );
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/embed"));
    expect(call).toBeTruthy();
    const body = JSON.parse(String((call![1] as RequestInit).body)) as {
      pow_catalog_version: string;
      pow_catalog_revision?: number;
    };
    expect(body.pow_catalog_version).toBe(POW_CATALOG_VERSION);
    expect(body.pow_catalog_revision).toBe(2);
    fetchSpy.mockRestore();
  });

  it("changes the rebuilt vector when the walk changes", async () => {
    const model = fixtureModel();
    const r1 = await reembedSessionCorpus(
      buildSessionCorpusRecord({
        sessionId: "a",
        kind: "learn",
        fieldModel: model,
        result: {
          kind: "verify",
          projectedPolicy: { sequence: ["r1"], steps: 1, excess: 0, distance: 0 },
        },
        proofOfWork: [],
      }),
    );
    const r2 = await reembedSessionCorpus(
      buildSessionCorpusRecord({
        sessionId: "b",
        kind: "verify",
        fieldModel: model,
        result: {
          kind: "verify",
          projectedPolicy: { sequence: ["r2"], steps: 1, excess: 0, distance: 0 },
        },
        proofOfWork: [],
      }),
    );
    expect(r1.vector).not.toEqual(r2.vector);
  });

  it("backup script reads proof of work payload inline, not stored vectors as the corpus", () => {
    const src = readFileSync(join(__dirname, "../../scripts/backup-session-corpus.ts"), "utf8");
    expect(src).toContain("proof_of_work");
    expect(src).toContain("payload");
    expect(src).not.toContain("--download-files");
    expect(src).not.toContain("getBlobStore");
    const pkg = readFileSync(join(__dirname, "../../package.json"), "utf8");
    expect(pkg).toContain("corpus:backup");
    expect(pkg).toContain("corpus:reembed");
    expect(pkg).toContain("corpus:harness");
    expect(pkg).not.toContain("corpus:train-flow");
  });
});
