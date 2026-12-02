/**
 * Public AI-use profile list for the simulation setup screen.
 * The model routing behind each id (slugs, reasoning settings, prompts) lives on
 * the simulation host. Keep ids in sync with the host's GET /simulate catalog.
 * No row is default-checked.
 */

export const REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE = 6;
export const REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE = 3;
export const REGION_SIMULATION_MAX_SAMPLES_PER_AI_USE = 12;

export type AiUseCatalogRow = {
  id: string;
  displayName: string;
  thinkingLabel: string;
  assistance: "hints" | "step-by-step" | "draft-and-revise" | "full-solve";
  imageInput: boolean;
  dataCollection: "allow" | "deny";
};

export const AI_USE_CATALOG: readonly AiUseCatalogRow[] = [
  {
    id: "gpt-mini-hints",
    displayName: "GPT Mini · hints",
    thinkingLabel: "standard",
    assistance: "hints",
    imageInput: true,
    dataCollection: "deny",
  },
  {
    id: "gpt-mini-full",
    displayName: "GPT Mini · full solve",
    thinkingLabel: "standard",
    assistance: "full-solve",
    imageInput: true,
    dataCollection: "deny",
  },
  {
    id: "claude-sonnet-steps",
    displayName: "Claude Sonnet · step-by-step",
    thinkingLabel: "medium",
    assistance: "step-by-step",
    imageInput: true,
    dataCollection: "deny",
  },
  {
    id: "gemini-flash-revise",
    displayName: "Gemini Flash · draft-and-revise",
    thinkingLabel: "low",
    assistance: "draft-and-revise",
    imageInput: true,
    dataCollection: "deny",
  },
  {
    id: "grok-solve",
    displayName: "Grok · full solve",
    thinkingLabel: "low",
    assistance: "full-solve",
    imageInput: false,
    dataCollection: "deny",
  },
  {
    id: "gemini-lite-hints",
    displayName: "Gemini Flash Lite · hints",
    thinkingLabel: "standard",
    assistance: "hints",
    imageInput: true,
    dataCollection: "deny",
  },
];

export const AI_USE_DEFAULT_CHECKED: readonly string[] = [];

export function aiUseCatalogById(id: unknown): AiUseCatalogRow | null {
  const key = String(id || "").trim();
  return AI_USE_CATALOG.find((row) => row.id === key) ?? null;
}

export function parseAiUseCatalogIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const row = aiUseCatalogById(item);
    if (!row || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(row.id);
  }
  return out;
}

export function clampSamplesPerAiUse(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE;
  return Math.max(
    REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE,
    Math.min(REGION_SIMULATION_MAX_SAMPLES_PER_AI_USE, n),
  );
}

export function publicAiUseCatalog(): Array<{
  id: string;
  displayName: string;
  thinkingLabel: string;
  imageInput: boolean;
  training: "denied" | "allowed";
}> {
  return AI_USE_CATALOG.map((row) => ({
    id: row.id,
    displayName: row.displayName,
    thinkingLabel: row.thinkingLabel,
    imageInput: row.imageInput,
    training: row.dataCollection === "allow" ? "allowed" : "denied",
  }));
}

export function aiUseSampleRunId(input: {
  catalogId: string;
  index: number;
  seed: string;
}): string {
  const catalogId = String(input.catalogId || "model").replace(/[^a-z0-9-]/gi, "-");
  const seed = String(input.seed || "s").replace(/[^a-z0-9._-]/gi, "").slice(0, 24);
  return `aiusim_${catalogId}_${input.index}_${seed}`;
}
