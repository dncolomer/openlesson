import { z } from "zod";

export const createApiKeyBodySchema = z
  .object({
    label: z.string().max(128, "Label must be a string with at most 128 characters").optional(),
    scopes: z.array(z.string()).optional(),
    expires_in_days: z
      .number()
      .int("expires_in_days must be an integer between 1 and 365")
      .min(1, "expires_in_days must be an integer between 1 and 365")
      .max(365, "expires_in_days must be an integer between 1 and 365")
      .optional(),
    organization_id: z.string().optional(),
    organizationId: z.string().optional(),
  })
  .passthrough();

export const updateApiKeyScopesBodySchema = z
  .object({
    scopes: z.array(z.string()).optional(),
  })
  .passthrough();

export const createOrganizationBodySchema = z
  .object({
    name: z.string().trim().min(1, "Organization name is required").max(160),
    logo: z.unknown().optional(),
  })
  .passthrough();

export const oauthConsentBodySchema = z.object({
  decision: z.enum(["approve", "deny"], { message: "invalid_decision" }),
});
