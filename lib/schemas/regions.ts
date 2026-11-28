import { z } from "zod";

export const createRegionBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().trim().min(1, "name is required").max(200),
    protocol_ids: z.array(z.string()).optional(),
    protocolIds: z.array(z.string()).optional(),
    flowIds: z.array(z.string()).optional(),
    strategy_ids: z.array(z.string()).optional(),
    strategyIds: z.array(z.string()).optional(),
    custom_strategies: z.unknown().optional(),
    customStrategies: z.unknown().optional(),
    samples_per_strategy: z.number().optional(),
    samplesPerStrategy: z.number().optional(),
    include_human_data: z.boolean().optional(),
    includeHumanData: z.boolean().optional(),
    ai_use_catalog_ids: z.array(z.string()).optional(),
    aiUseCatalogIds: z.array(z.string()).optional(),
    samples_per_ai_use: z.number().optional(),
    samplesPerAiUse: z.number().optional(),
  })
  .passthrough();

export const updateRegionBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().trim().min(1, "name is required").max(200),
  })
  .passthrough();

export const simulateRegionBodySchema = z
  .object({
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
    strategy_ids: z.array(z.string()).optional(),
    strategyIds: z.array(z.string()).optional(),
    custom_strategies: z.unknown().optional(),
    customStrategies: z.unknown().optional(),
    samples_per_strategy: z.number().optional(),
    samplesPerStrategy: z.number().optional(),
    ai_use_catalog_ids: z.array(z.string()).optional(),
    aiUseCatalogIds: z.array(z.string()).optional(),
    samples_per_ai_use: z.number().optional(),
    samplesPerAiUse: z.number().optional(),
    flowIds: z.array(z.string()).optional(),
  })
  .passthrough();
