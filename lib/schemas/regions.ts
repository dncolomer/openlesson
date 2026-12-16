import { z } from "zod";
import {
  PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE,
  professorDefinedSimulationFields,
} from "@/lib/regions/rejected-simulation-input";

function rejectProfessorDefinedSimulationStrategies<T extends z.ZodType>(schema: T) {
  return schema.superRefine((value, ctx) => {
    if (!value || typeof value !== "object") return;
    const keys = professorDefinedSimulationFields(value as Record<string, unknown>);
    if (!keys.length) return;
    ctx.addIssue({
      code: "custom",
      message: PROFESSOR_DEFINED_SIMULATION_REJECTED_MESSAGE,
      path: [keys[0]!],
    });
  });
}

export const createRegionBodySchema = rejectProfessorDefinedSimulationStrategies(
  z
    .object({
      organization_id: z.string().optional(),
      organizationId: z.string().optional(),
      name: z.string().trim().min(1, "name is required").max(200),
      protocol_ids: z.array(z.string()).optional(),
      protocolIds: z.array(z.string()).optional(),
      flowIds: z.array(z.string()).optional(),
      samples_per_strategy: z.number().optional(),
      samplesPerStrategy: z.number().optional(),
      include_human_data: z.boolean().optional(),
      includeHumanData: z.boolean().optional(),
      ai_use_catalog_ids: z.array(z.string()).optional(),
      aiUseCatalogIds: z.array(z.string()).optional(),
      samples_per_ai_use: z.number().optional(),
      samplesPerAiUse: z.number().optional(),
    })
    .passthrough(),
);

export const updateRegionBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().trim().min(1, "name is required").max(200),
  })
  .passthrough();

export const simulateRegionBodySchema = rejectProfessorDefinedSimulationStrategies(
  z
    .object({
      organization_id: z.string().optional(),
      organizationId: z.string().optional(),
      samples_per_strategy: z.number().optional(),
      samplesPerStrategy: z.number().optional(),
      ai_use_catalog_ids: z.array(z.string()).optional(),
      aiUseCatalogIds: z.array(z.string()).optional(),
      samples_per_ai_use: z.number().optional(),
      samplesPerAiUse: z.number().optional(),
      flowIds: z.array(z.string()).optional(),
    })
    .passthrough(),
);
