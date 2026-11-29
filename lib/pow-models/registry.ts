import { DIGITAL_CANVAS_POW_MODEL_ID, DIGITAL_CANVAS_POW_MODEL_V1 } from "./digital-canvas-v1";
import type { PowModelDefinition, PowModelId } from "./types";

export const DEFAULT_POW_MODEL_ID: PowModelId = DIGITAL_CANVAS_POW_MODEL_ID;

export const POW_MODELS_REGISTRY: Readonly<Record<PowModelId, PowModelDefinition>> = {
  [DIGITAL_CANVAS_POW_MODEL_ID]: DIGITAL_CANVAS_POW_MODEL_V1,
};

export function listPowModels(): readonly PowModelDefinition[] {
  return Object.values(POW_MODELS_REGISTRY);
}

export function isRegisteredPowModelId(value: unknown): value is PowModelId {
  return typeof value === "string" && value in POW_MODELS_REGISTRY;
}

export function resolvePowModelId(value: unknown): PowModelId {
  if (isRegisteredPowModelId(value)) return value;
  return DEFAULT_POW_MODEL_ID;
}

export function getPowModel(id?: string | null): PowModelDefinition {
  const resolved = resolvePowModelId(id);
  return POW_MODELS_REGISTRY[resolved];
}

export function isPowActionBatched(
  action: string | null | undefined,
  model: PowModelDefinition = DIGITAL_CANVAS_POW_MODEL_V1,
): boolean {
  if (!action) return false;
  return model.batching.batchedActions.includes(action);
}

export function stampPowModelMetadata(
  metadata: Record<string, unknown> | null | undefined,
  modelId: PowModelId = DEFAULT_POW_MODEL_ID,
): Record<string, unknown> {
  const existing =
    metadata && typeof metadata === "object" && !Array.isArray(metadata) ? metadata : {};
  const existingModel = existing.pow_model;
  return {
    ...existing,
    pow_model: isRegisteredPowModelId(existingModel) ? existingModel : modelId,
  };
}
