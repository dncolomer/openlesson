/**
 * Professors and API clients cannot choose simulated approaches.
 * Uncertain Systems prepares simulated data.
 */

export const PROFESSOR_DEFINED_SIMULATION_FIELD_KEYS = [
  "strategy_ids",
  "strategyIds",
  "custom_strategies",
  "customStrategies",
] as const;

export type ProfessorDefinedSimulationField =
  (typeof PROFESSOR_DEFINED_SIMULATION_FIELD_KEYS)[number];

export const PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE =
  "Do not send strategy_ids, strategyIds, custom_strategies, or customStrategies. Uncertain Systems prepares simulated data.";

export function professorDefinedSimulationFields(
  body: Record<string, unknown> | null | undefined,
): ProfessorDefinedSimulationField[] {
  if (!body || typeof body !== "object") return [];
  return PROFESSOR_DEFINED_SIMULATION_FIELD_KEYS.filter((key) =>
    Object.prototype.hasOwnProperty.call(body, key),
  );
}

export function assertNoProfessorDefinedSimulationStrategies(
  body: Record<string, unknown> | null | undefined,
): void {
  if (professorDefinedSimulationFields(body).length === 0) return;
  throw new Error(PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE);
}
