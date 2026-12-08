import { describe, expect, it } from "vitest";
import { jobsPublicPayload, type RegionSimulationJobRow } from "@/lib/regions/region-simulation-jobs";
import {
  interpretRegionSimulationJobPayload,
  pollRegionSimulationJob,
  regionSimulationJobsPath,
} from "@/lib/regions/region-simulation-client";

function jobRow(overrides: Partial<RegionSimulationJobRow> = {}): RegionSimulationJobRow {
  return {
    id: "job-1",
    owner_user_id: "user-1",
    region_id: "region-1",
    product: "verification",
    family: "exploration",
    follow_up_job_id: null,
    status: "done",
    plan: {
      family: "exploration",
      name: "R",
      kind: "verification",
      flows: [],
      strategies: [],
      samplesPerStrategy: 3,
      includeHumanData: false,
      catalogIds: [],
      samplesPerAiUse: 0,
    },
    plan_cursor: 1,
    checkpoint: null,
    lease_owner: null,
    lease_until: null,
    progress: [],
    result: null,
    cost_usd: 0,
    error: null,
    created_at: "2026-12-08T00:00:00.000Z",
    updated_at: "2026-12-08T00:00:00.000Z",
    ...overrides,
  };
}

describe("region simulation client", () => {
  it("treats a completed job with a region as success even when error is null", () => {
    const interpreted = interpretRegionSimulationJobPayload({
      type: "jobs",
      status: "done",
      regionId: "region-1",
      error: null,
    });
    expect(interpreted.phase).toBe("done");
    expect(interpreted.regionId).toBe("region-1");
    expect(jobsPublicPayload(jobRow({ error: null }))).not.toHaveProperty("error");
  });

  it("keeps a queued 202 job pending instead of failed", () => {
    expect(
      interpretRegionSimulationJobPayload(
        { type: "jobs", status: "queued", jobId: "job-1", regionId: null, error: null },
        202,
      ).phase,
    ).toBe("pending");
  });

  it("still reports a failed job as failed", () => {
    const interpreted = interpretRegionSimulationJobPayload({
      type: "jobs",
      status: "failed",
      error: "host down",
    });
    expect(interpreted.phase).toBe("failed");
    expect(interpreted.error).toBe("host down");
  });

  it("polls until the region exists and ignores a 404 in between", async () => {
    const calls: string[] = [];
    const done = await pollRegionSimulationJob({
      jobId: "job-1",
      jobsPath: regionSimulationJobsPath("/api/lti/region-simulation"),
      intervalMs: 0,
      attempts: 8,
      sleep: async () => undefined,
      fetchImpl: async (url, init) => {
        calls.push(`${init?.method || "GET"} ${url}`);
        if (String(url).includes("/tick")) {
          return new Response("{}", { status: 200 });
        }
        if (calls.filter((row) => row.startsWith("GET")).length < 2) {
          return new Response(JSON.stringify({ error: { code: "not_found", message: "Job not found" } }), {
            status: 404,
          });
        }
        return new Response(
          JSON.stringify({ type: "jobs", status: "done", regionId: "region-9", jobId: "job-1" }),
          { status: 200 },
        );
      },
    });
    expect(regionSimulationJobsPath("/api/lti/region-simulation")).toBe(
      "/api/lti/region-simulation/jobs",
    );
    expect(done.regionId).toBe("region-9");
    expect(calls.some((row) => row.includes("/api/lti/region-simulation/jobs/job-1"))).toBe(true);
  });
});
