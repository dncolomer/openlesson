/**
 * Per-learner Skills Model on read. Host POST /v1/skills when K >= 3.
 */

import { requestV4SkillsModel } from "@/lib/flowcfg-embeddings-api";
import { POW_CATALOG_VERSION } from "@/lib/pow-catalog";
import {
  insufficientSkillsModel,
  parseSkillsModelPayload,
  SKILLS_MODEL_MIN_SESSIONS,
  unavailableSkillsModel,
  type SkillsInput,
  type SkillsModelReading,
} from "@/lib/readings/v4-axes";

export { SKILLS_MODEL_MIN_SESSIONS };

const SKILLS_MODEL_TIMEOUT_MS = 8000;

export function skillsModelFromSessionCount(
  sessionCount: number,
  taxonomies?: SkillsModelReading["taxonomies"],
): SkillsModelReading {
  if (sessionCount < SKILLS_MODEL_MIN_SESSIONS) {
    return insufficientSkillsModel(sessionCount);
  }
  if (taxonomies?.length) {
    return {
      status: "ready",
      min_sessions: SKILLS_MODEL_MIN_SESSIONS,
      session_count: sessionCount,
      taxonomies,
    };
  }
  return unavailableSkillsModel(sessionCount);
}

export async function resolveSkillsModel(input: {
  sessionCount: number;
  probabilities?: SkillsInput[];
  timeoutMs?: number;
}): Promise<SkillsModelReading> {
  const sessionCount = Math.max(0, Math.round(input.sessionCount));
  if (sessionCount < SKILLS_MODEL_MIN_SESSIONS) {
    return insufficientSkillsModel(sessionCount);
  }
  const probabilities = (input.probabilities ?? []).filter(Boolean);
  if (probabilities.length < SKILLS_MODEL_MIN_SESSIONS) {
    return insufficientSkillsModel(probabilities.length || sessionCount);
  }
  const payload = await requestV4SkillsModel({
    probabilities,
    pow_catalog_version: POW_CATALOG_VERSION,
    timeoutMs: input.timeoutMs ?? SKILLS_MODEL_TIMEOUT_MS,
  });
  if (!payload) return unavailableSkillsModel(sessionCount);
  return parseSkillsModelPayload(payload.host_response ?? payload, sessionCount);
}

export async function resolveSkillsModelsForPeople<T>(
  people: readonly T[],
  inputs: (person: T) => { sessionCount: number; probabilities?: SkillsInput[] },
): Promise<SkillsModelReading[]> {
  return Promise.all(people.map((person) => resolveSkillsModel(inputs(person))));
}
