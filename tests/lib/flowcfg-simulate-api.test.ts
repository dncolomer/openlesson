import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { simulateAiUseRound, simulateExplorationWalk } from "@/lib/flowcfg-simulate-api";

const plan = {
  index: 0,
  strategyId: "exploit-heavy",
  flowId: "flow-a",
  problem: "What is a limit?",
  problemIndex: 0,
  seed: "seed-1",
};

describe("simulation host client", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("FLOWCFG_EMBEDDINGS_BASE_URL", "https://host.example/");
    vi.stubEnv("FLOWCFG_EMBEDDINGS_API_KEY", "host-key");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts one walk to /simulate/step with the host key", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ model: { rootId: "r" }, sequence: ["r"], pow: [], vector: [0] }),
    );
    const walk = await simulateExplorationWalk({ plan, strategies: [{ id: "exploit-heavy" }] });
    expect(walk.sequence).toEqual(["r"]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://host.example/simulate/step");
    expect(init.headers.Authorization).toBe("Bearer host-key");
    const body = JSON.parse(init.body);
    expect(body.op).toBe("walk");
    expect(body.plan.seed).toBe("seed-1");
  });

  it("sends the organization's OpenRouter key only in the AI round body", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ checkpoint: { run_id: "r1" }, done: false, failed: null, costUsd: 0.01, model: {} }),
    );
    const round = await simulateAiUseRound({
      catalogId: "gpt-mini-hints",
      runId: "r1",
      problem: "p",
      seed: "s",
      planCursor: 2,
      sampleIndex: 1,
      checkpoint: null,
      openRouterApiKey: "org-key",
    });
    expect(round.done).toBe(false);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers.Authorization).toBe("Bearer host-key");
    expect(JSON.parse(init.body)).toMatchObject({ op: "ai-round", apiKey: "org-key", planCursor: 2 });
  });

  it("surfaces the host error message", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: { message: "Spend limit reached." } }, { status: 429 }),
    );
    await expect(simulateExplorationWalk({ plan })).rejects.toThrow("Spend limit reached.");
  });

  it("requires host configuration", async () => {
    vi.stubEnv("FLOWCFG_EMBEDDINGS_BASE_URL", "");
    await expect(simulateExplorationWalk({ plan })).rejects.toThrow(/required/);
  });
});
