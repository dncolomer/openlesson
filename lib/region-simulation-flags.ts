/**
 * Region simulation feature configuration.
 * Durable jobs and canvas-faithful exploration are always enabled.
 */

export function regionSimulationJobsEnabled(): boolean {
  return true;
}

export function regionSimulationCanvasFaithfulEnabled(): boolean {
  return true;
}

export function regionSimulationAiUseEnabled(): boolean {
  return process.env.REGION_SIM_AI_USE !== "0";
}

export function regionSimulationCronSecret(): string {
  return String(process.env.CRON_SECRET || "").trim();
}
