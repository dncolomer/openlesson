import { DIGITAL_CANVAS_POW_MODEL_ID, DIGITAL_CANVAS_POW_MODEL_V1 } from "./digital-canvas-v1";
import type { PowActionSpec, PowModelDefinition, PowModelId } from "./types";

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

export function powModelDisplayName(model: Pick<PowModelDefinition, "name" | "version">): string {
  return `${model.name} v${model.version}`;
}

function normalizeToken(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function powActionToolActionVariants(spec: Pick<PowActionSpec, "toolAction">): string[] {
  const raw = spec.toolAction.trim();
  if (!raw || raw === "(any)") return [];
  return raw
    .split("|")
    .map((part) => normalizeToken(part))
    .filter(Boolean);
}

export function findPowCatalogAction(
  input: { toolName?: unknown; toolAction?: unknown },
  model: PowModelDefinition = DIGITAL_CANVAS_POW_MODEL_V1,
): PowActionSpec | null {
  const toolAction = normalizeToken(input.toolAction);
  if (!toolAction) return null;
  const toolName = normalizeToken(input.toolName);

  const matches = (spec: PowActionSpec) => {
    const variants = powActionToolActionVariants(spec);
    if (variants.includes(toolAction) || normalizeToken(spec.id) === toolAction) return true;
    if (spec.toolAction === "(any)" && (!toolName || normalizeToken(spec.toolName) === toolName)) {
      return true;
    }
    return false;
  };

  if (toolName) {
    for (const spec of model.actions) {
      if (normalizeToken(spec.toolName) !== toolName) continue;
      if (matches(spec)) return spec;
    }
    return null;
  }

  for (const spec of model.actions) {
    if (matches(spec)) return spec;
  }
  return null;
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
