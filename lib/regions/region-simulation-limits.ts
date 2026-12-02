export const OPENROUTER_ORG_KEY_MISSING = "OpenRouter API key is not configured for this organization";

/** Per-job spend cap (USD) for AI-use simulation on the organization's own OpenRouter key. */
export function openRouterJobMaxUsd(): number {
  const raw = Number(process.env.OPENROUTER_JOB_MAX_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : 5;
}
