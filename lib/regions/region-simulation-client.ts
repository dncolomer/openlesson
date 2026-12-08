/**
 * Client helpers for durable region-simulation jobs: interpret a job payload
 * without treating a successful (or still-running) job as a failure, and poll
 * until the region exists.
 */

import { errorMessageFromBody } from "@/lib/api-error-envelope";
import { withOrganizationId } from "@/lib/organization/active-organization-client";
import {
  regionIdFromSimulationJobPayload,
  type RegionSimulationProgress,
} from "@/lib/regions/region-simulation";

/** 2s between polls. 480 attempts ≈ 16 minutes, covering slow seed generation. */
export const REGION_SIMULATION_POLL_MS = 2_000;
export const REGION_SIMULATION_POLL_ATTEMPTS = 480;

export type RegionSimulationJobPhase = "done" | "failed" | "pending";

export type InterpretedRegionSimulationJob = {
  phase: RegionSimulationJobPhase;
  jobId: string;
  regionId: string;
  followUpJobId: string;
  error: string;
};

export function regionSimulationJobsPath(apiPath: string): string {
  return `${String(apiPath || "").replace(/\/$/, "")}/jobs`;
}

function jobErrorText(payload: Record<string, unknown> | null | undefined): string {
  if (!payload) return "";
  const nested = errorMessageFromBody(payload, "");
  if (nested) return nested;
  const raw = payload.error;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return "";
}

export function interpretRegionSimulationJobPayload(
  payload: Record<string, unknown> | null | undefined,
  httpStatus?: number,
): InterpretedRegionSimulationJob {
  const jobId = String(payload?.jobId || payload?.explorationJobId || "").trim();
  const followUpJobId = String(payload?.followUpJobId || payload?.aiUseJobId || "").trim();
  const regionId = regionIdFromSimulationJobPayload(payload);
  const jobStatus = String(payload?.status || "").trim();
  const error = jobErrorText(payload);

  if (httpStatus === 401 || httpStatus === 403) {
    return {
      phase: "failed",
      jobId,
      regionId,
      followUpJobId,
      error: error || "Could not run simulation",
    };
  }
  if (jobStatus === "failed") {
    return {
      phase: "failed",
      jobId,
      regionId,
      followUpJobId,
      error: error || "Simulation job failed",
    };
  }
  if (jobStatus === "done" && regionId) {
    return { phase: "done", jobId, regionId, followUpJobId, error: "" };
  }
  if (regionId && jobStatus !== "queued" && jobStatus !== "running") {
    return { phase: "done", jobId, regionId, followUpJobId, error: "" };
  }
  return { phase: "pending", jobId, regionId, followUpJobId, error: "" };
}

export async function pollRegionSimulationJob(input: {
  jobId: string;
  jobsPath: string;
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
  sleep?: (ms: number) => Promise<void>;
  onProgress?: (progress: RegionSimulationProgress[]) => void;
  attempts?: number;
  intervalMs?: number;
}): Promise<Record<string, unknown>> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const sleep = input.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const attempts = input.attempts ?? REGION_SIMULATION_POLL_ATTEMPTS;
  const intervalMs = input.intervalMs ?? REGION_SIMULATION_POLL_MS;
  const jobsPath = String(input.jobsPath || "").replace(/\/$/, "");
  let last: Record<string, unknown> = {};

  for (let i = 0; i < attempts; i += 1) {
    const status = await fetchImpl(withOrganizationId(`${jobsPath}/${input.jobId}`));
    const payload = (await status.json().catch(() => ({}))) as Record<string, unknown>;
    last = payload;
    if (Array.isArray(payload.progress)) {
      input.onProgress?.(payload.progress as RegionSimulationProgress[]);
    }
    const interpreted = interpretRegionSimulationJobPayload(payload, status.status);
    if (interpreted.phase === "failed") {
      throw new Error(interpreted.error || "Simulation job failed");
    }
    if (interpreted.phase === "done") return payload;
    const jobStatus = String(payload.status || "");
    if (jobStatus === "queued" || jobStatus === "running" || !jobStatus) {
      await fetchImpl(withOrganizationId(`${jobsPath}/${input.jobId}/tick`), {
        method: "POST",
      }).catch(() => null);
    }
    await sleep(intervalMs);
  }

  if (regionIdFromSimulationJobPayload(last)) return last;
  throw new Error("Simulation job timed out");
}
