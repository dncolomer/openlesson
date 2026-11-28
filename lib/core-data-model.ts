/**
 * Canonical types for knowledge verification protocols,
 * sessions, proof of work, embeddings, and knowledge regions.
 */

export const SESSION_KINDS = ["verify"] as const;
export type SessionKind = (typeof SESSION_KINDS)[number];

export const SESSION_STATUSES = ["pending", "in_progress", "completed", "revoked"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const PROOF_OF_WORK_TYPES = ["tool", "screen", "video", "eeg"] as const;
export type ProofOfWorkType = (typeof PROOF_OF_WORK_TYPES)[number];

export const EMBEDDING_FAMILIES = ["verify"] as const;
export type EmbeddingFamily = (typeof EMBEDDING_FAMILIES)[number];

export const FLOW_EMBEDDING_ALGORITHM_V1 = "flowcfg-v1-d96" as const;
export const FLOW_EMBEDDING_DIM_V1 = 96 as const;
export const VERIFY_EMBEDDING_MODEL_ID = "verify-flowcfg-v1-d96" as const;

export const EMBEDDING_MODEL_IDS = [VERIFY_EMBEDDING_MODEL_ID] as const;
export type EmbeddingModelId = (typeof EMBEDDING_MODEL_IDS)[number];

export const POW_MODEL_VERSION = "pow-model-v1" as const;

export type FlowQuestion = {
  id: string;
  text: string;
};

export type ProjectedPolicy = {
  sequence: string[];
  steps: number;
  excess: number;
  distance: number;
};

export type VerifyAnswer = {
  id: string;
  identity: string;
  source: "runner" | "skill";
  questionId: string | null;
  prompt: string;
  createdAt: string;
};

export type VerifyResult = {
  kind: "verify";
  projectedPolicy: ProjectedPolicy | null;
  knowledgeRegionId: string | null;
  answers: VerifyAnswer[];
};

export type SessionResult = VerifyResult;

export type EmbeddingModel = {
  id: EmbeddingModelId;
  family: EmbeddingFamily;
  version: string;
  algorithmId: typeof FLOW_EMBEDDING_ALGORITHM_V1;
  dim: typeof FLOW_EMBEDDING_DIM_V1;
};

export const EMBEDDING_MODELS_V1: readonly EmbeddingModel[] = [
  {
    id: VERIFY_EMBEDDING_MODEL_ID,
    family: "verify",
    version: "v1",
    algorithmId: FLOW_EMBEDDING_ALGORITHM_V1,
    dim: FLOW_EMBEDDING_DIM_V1,
  },
];

export function embeddingModelIdForFamily(_family?: EmbeddingFamily): EmbeddingModelId {
  return VERIFY_EMBEDDING_MODEL_ID;
}

export function parseSessionKind(value: unknown): SessionKind | null {
  return SESSION_KINDS.includes(value as SessionKind) ? (value as SessionKind) : null;
}

export function parseProofOfWorkType(value: unknown): ProofOfWorkType | null {
  return PROOF_OF_WORK_TYPES.includes(value as ProofOfWorkType)
    ? (value as ProofOfWorkType)
    : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function asFiniteNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function parseProjectedPolicy(value: unknown): ProjectedPolicy | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const sequence = asStringArray(record.sequence);
  if (!sequence.length) return null;
  return {
    sequence,
    steps: Math.max(0, Math.round(asFiniteNumber(record.steps, sequence.length))),
    excess: asFiniteNumber(record.excess),
    distance: asFiniteNumber(record.distance),
  };
}

export function parseSessionResult(value: unknown): SessionResult | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const kind = parseSessionKind(record.kind);
  if (kind === "verify") {
    const answers = Array.isArray(record.answers)
      ? record.answers.flatMap((item): VerifyAnswer[] => {
          if (!item || typeof item !== "object" || Array.isArray(item)) return [];
          const answer = item as Record<string, unknown>;
          const id = typeof answer.id === "string" ? answer.id.trim() : "";
          const identity = typeof answer.identity === "string" ? answer.identity.trim() : "";
          const prompt = typeof answer.prompt === "string" ? answer.prompt : "";
          if (!id || !identity) return [];
          return [
            {
              id,
              identity,
              source: answer.source === "skill" ? "skill" : "runner",
              questionId:
                typeof answer.questionId === "string" && answer.questionId.trim()
                  ? answer.questionId
                  : null,
              prompt,
              createdAt: typeof answer.createdAt === "string" ? answer.createdAt : "",
            },
          ];
        })
      : [];
    return {
      kind: "verify",
      projectedPolicy: parseProjectedPolicy(record.projectedPolicy),
      knowledgeRegionId:
        typeof record.knowledgeRegionId === "string" && record.knowledgeRegionId.trim()
          ? record.knowledgeRegionId
          : null,
      answers,
    };
  }
  return null;
}
