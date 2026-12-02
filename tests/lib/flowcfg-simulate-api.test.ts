import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSimulationJob, getSimulationJob } from "@/lib/flowcfg-simulate-api";

const request = {
  idempotencyKey: "job-1",
  label: "Fractions",
  flows: [{ id: "flow-a", name: "Fractions", problems: ["What is a limit?"] }],
  strategies: [{ id: "exploit-heavy" }, { id: "custom-doubter-abcd", name: "Doubter", instructions: "Doubt." }],
  samplesPerStrategy: 6,
  aiUse: { catalogIds: ["gpt-mini-hints"], samplesPerAiUse: 3 },
  includeHumanData: true,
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

  it("starts one job with the host key and no model key", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "wrun_abc123", duplicate: false }, { status: 202 }));
    const job = await createSimulationJob(request);
    expect(job).toEqual({ id: "wrun_abc123", duplicate: false });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://host.example/simulate/jobs");
    expect(init.headers.Authorization).toBe("Bearer host-key");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      idempotency_key: "job-1",
      samples_per_strategy: 6,
      ai_use: { catalog_ids: ["gpt-mini-hints"], samples_per_ai_use: 3 },
      include_human_data: true,
    });
    expect(JSON.stringify(body)).not.toMatch(/apiKey|api_key|openrouter/i);
  });

  it("polls a page of samples", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ id: "wrun_abc123", status: "running", progress: null, samples: [{ run_id: "s1" }], next_cursor: 3, has_more: true }),
    );
    const status = await getSimulationJob("wrun_abc123", { cursor: 2, limit: 25 });
    expect(status.samples).toHaveLength(1);
    expect(status.has_more).toBe(true);
    expect(fetchMock.mock.calls[0]![0]).toBe("https://host.example/simulate/jobs/wrun_abc123?cursor=2&limit=25");
  });

  it("surfaces the host error message", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: { message: "Job not found." } }, { status: 404 }));
    await expect(getSimulationJob("wrun_x", { cursor: 0, limit: 1 })).rejects.toThrow("Job not found.");
  });

  it("requires host configuration", async () => {
    vi.stubEnv("FLOWCFG_EMBEDDINGS_BASE_URL", "");
    await expect(createSimulationJob(request)).rejects.toThrow(/required/);
  });
});
