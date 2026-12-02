/**
 * Shared Protocol API / Knowledge Regions API documentation catalog.
 * Docs UI, public /skill.md, and generated partner skills all read this.
 */

import { FLOW_EMBEDDING_MODEL_ID } from "@/lib/flow-embedding";
import {
  EXPLORATION_STRATEGIES,
  EXPLORATION_STRATEGY_IDS,
} from "@/lib/regions/region-simulation";
import { AGENT_TOOL_SURFACE, type AgentToolSurfaceEntry } from "./agent-tool-surface";
import { MCP_EVIDENCE_TOOLS } from "./mcp-tools/evidence-tools";
import {
  AGENT_API_EXAMPLE_JOB_ID,
  AGENT_API_EXAMPLE_ORG_ID,
  AGENT_API_EXAMPLE_PROTOCOL_ID,
  AGENT_API_EXAMPLE_REGION_ID,
  AGENT_API_EXAMPLE_RUN_ID,
  agentApiExampleSnippets,
  agentApiRequestExample,
  type AgentApiExampleLanguage,
} from "./agent-api-examples";

/** Per-model centroid stats on knowledge region responses (default model first). */
const MODEL_VERSIONS_EXAMPLE = [
  { model_id: "flowcfg-v2.1-learned-d96", is_default: true, dim: 96, cosine_threshold: 0.82, mean_radius: 0.21, subject_count: 12 },
  { model_id: "flowcfg-v1-d96", is_default: false, dim: 96, cosine_threshold: 0.78, mean_radius: 0.25, subject_count: 12 },
];

export type AgentApiErrorDoc = {
  id: string;
  code: string;
  status: number;
  message: string;
  details?: Record<string, unknown>;
  summary: string;
  tools: "all" | readonly string[];
};

export type AgentApiSchemaDoc = {
  id: string;
  title: string;
  kind: "request" | "response";
  summary: string;
  example: Record<string, unknown> | unknown[];
  tools: readonly string[];
};

export const AGENT_API_PUBLIC_ERRORS: readonly AgentApiErrorDoc[] = [
  {
    id: "unauthorized",
    code: "unauthorized",
    status: 401,
    message: "Missing or invalid Authorization header",
    summary: "Bearer key missing or invalid.",
    tools: "all",
  },
  {
    id: "key_revoked",
    code: "key_revoked",
    status: 401,
    message: "API key has been revoked",
    summary: "Key is inactive.",
    tools: "all",
  },
  {
    id: "key_expired",
    code: "key_expired",
    status: 401,
    message: "API key has expired",
    summary: "Key past expires_at.",
    tools: "all",
  },
  {
    id: "forbidden",
    code: "forbidden",
    status: 403,
    message: "Forbidden",
    summary: "Caller is not a member of the requested organization.",
    tools: "all",
  },
  {
    id: "organization_id_required",
    code: "organization_id_required",
    status: 400,
    message: "organization_id is required",
    summary: "Pass organization_id in JSON, query, or X-Organization-Id.",
    tools: "all",
  },
  {
    id: "rate_limit_exceeded",
    code: "rate_limit_exceeded",
    status: 429,
    message: "API rate limit exceeded",
    details: { limit: 120, remaining: 0 },
    summary: "120 requests per minute per key.",
    tools: "all",
  },
  {
    id: "not_found",
    code: "not_found",
    status: 404,
    message: "Protocol not found",
    summary: "Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.",
    tools: [
      "get_protocol",
      "get_protocol_url",
      "update_protocol",
      "delete_protocol",
      "get_knowledge_region",
      "update_knowledge_region",
      "delete_knowledge_region",
      "simulate_knowledge_region",
      "get_knowledge_region_job",
      "get_knowledge_region_run",
      "get_knowledge_region_candidate",
      "get_knowledge_region_uncertainty_model",
    ],
  },
  {
    id: "validation_error",
    code: "validation_error",
    status: 400,
    message: "challenge is required",
    summary: "Write bodies that fail authoring or wizard validation.",
    tools: [
      "create_protocol",
      "update_protocol",
      "upload_protocol_file",
      "generate_protocol_unsys_seed",
      "create_knowledge_region",
      "update_knowledge_region",
      "simulate_knowledge_region",
    ],
  },
];

export const AGENT_API_SCHEMAS: readonly AgentApiSchemaDoc[] = [
  {
    id: "enforced_channels",
    title: "enforced_channels",
    kind: "request",
    summary: "Channels the protocol run requires. Audio default on for written protocols.",
    example: { audio: true, muse: false, video: false, screenshots: false },
    tools: ["create_protocol", "update_protocol"],
  },
  {
    id: "canvas_capture",
    title: "canvas_capture",
    kind: "request",
    summary: "Store mermaid documents of the Work canvas every N actions. Default off.",
    example: { enabled: true, every_actions: 8 },
    tools: ["create_protocol", "update_protocol"],
  },
  {
    id: "answers_model_seed",
    title: "answers_model_seed",
    kind: "request",
    summary:
      "Uncertainty model. Canonical { model } with priced parent→child edges, or nested { title, children, weight }. Aliases uncertainty_model, unsys_model. JSON string accepted.",
    example: {
      model: {
        rootId: "linear-systems",
        branches: [
          {
            id: "linear-systems",
            title: "Linear systems",
            parentId: null,
            observation: "Ax = b",
            children: [
              { id: "row-reduce", title: "Row reduce", weight: 0.3 },
              { id: "inverse", title: "Inverse", weight: 0.8 },
            ],
          },
        ],
      },
    },
    tools: ["create_protocol", "update_protocol", "generate_protocol_unsys_seed"],
  },
  {
    id: "opening_canvas_scene",
    title: "opening_canvas_scene",
    kind: "request",
    summary: "Prepared board source. The Work canvas is the challenge.",
    example: { elements: [], appState: {}, files: {} },
    tools: ["create_protocol", "update_protocol"],
  },
  {
    id: "artifacts",
    title: "artifacts",
    kind: "request",
    summary:
      "From files source, or Unsys context on a written challenge. Pass file_id from upload_protocol_file (opaque BlobStore id), or inline base64 data.",
    example: [{ name: "brief.pdf", mime_type: "application/pdf", file_id: "file_…" }],
    tools: ["create_protocol", "update_protocol", "generate_protocol_unsys_seed"],
  },
  {
    id: "protocol",
    title: "protocol",
    kind: "response",
    summary: "Presented knowledge verification protocol.",
    example: {
      id: AGENT_API_EXAMPLE_PROTOCOL_ID,
      name: "Linear systems",
      challenge: "Solve Ax = b",
      questions: ["Solve Ax = b"],
      artifacts: [],
      duration_minutes: null,
      authoring_source: "problem",
      exact_problem_on_canvas: true,
      generate_problem_on_open: false,
      opening_canvas_scene: null,
      answers_model_seed: null,
      enforced_channels: { audio: true, muse: false, video: false, screenshots: false },
      canvas_capture: { enabled: false, everyActions: 8 },
    public_token: "vf_…",
    owner_user_id: "user_…",
      organization_id: AGENT_API_EXAMPLE_ORG_ID,
      protocol_setting_id: null,
      created_at: "2026-11-27T00:00:00.000Z",
      updated_at: "2026-11-27T00:00:00.000Z",
    },
    tools: ["create_protocol", "get_protocol", "update_protocol", "list_protocols"],
  },
  {
    id: "protocol_url",
    title: "protocol_url",
    kind: "response",
    summary: "Public launch URL. identity is null when the learner will be asked for an ID.",
    example: {
      protocol_id: AGENT_API_EXAMPLE_PROTOCOL_ID,
      url: "https://uncertain.systems/v/vf_…?identity=learner-42",
      path: "/v/vf_…?identity=learner-42",
      identity: "learner-42",
    },
    tools: ["get_protocol_url"],
  },
  {
    id: "protocol_setting_style",
    title: "protocol setting style (paintable parts)",
    kind: "request",
    summary:
      "No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.",
    example: {
      name: "Night rail",
      preset: "dark",
      style: {
        tokens: {
          background: "#000000",
          panel: "#000000",
          border: "rgba(255,255,255,0.3)",
          text: "#ffffff",
          muted: "rgba(255,255,255,0.4)",
          accent: "#ffffff",
          overlay: "rgba(0,0,0,0.55)",
        },
        canvas: {
          background: "#0a0a0a",
          stroke: "#e1e1e1",
          zen_mode: true,
          grid_mode: true,
        },
        background_image: "https://example.com/still.png",
      },
    },
    tools: [
      "create_protocol_setting",
      "update_protocol_setting",
      "list_protocol_settings",
      "get_protocol_setting",
    ],
  },
  {
    id: "custom_strategies",
    title: "custom_strategies",
    kind: "request",
    summary:
      "Custom exploration strategies for create_knowledge_region and simulate_knowledge_region. A prompt string, { prompt }, or { name, prompt } is enough. Included even when strategy_ids omits the generated custom id.",
    example: [
      { prompt: "Ask more questions before you commit to an answer." },
      { name: "Stay on substitution", prompt: "Pick substitution and stay with it." },
      "Stay on substitution and do not switch methods.",
    ],
    tools: ["create_knowledge_region", "simulate_knowledge_region"],
  },
  {
    id: "knowledge_region_create",
    title: "create_knowledge_region",
    kind: "request",
    summary:
      "Simulation wizard body. strategy_ids are built-in catalog ids. custom_strategies add prompt-defined walks.",
    example: {
      organization_id: AGENT_API_EXAMPLE_ORG_ID,
      name: "Linear systems region",
      protocol_ids: [AGENT_API_EXAMPLE_PROTOCOL_ID],
      strategy_ids: ["exploit-heavy", "information-seeking"],
      custom_strategies: [{ prompt: "Ask more questions before you commit to an answer." }],
      samples_per_strategy: 12,
      include_human_data: false,
      ai_use_catalog_ids: [],
      samples_per_ai_use: 6,
    },
    tools: ["create_knowledge_region", "simulate_knowledge_region"],
  },
  {
    id: "knowledge_region_options",
    title: "knowledge_region_options",
    kind: "response",
    summary: "Wizard options: protocols, built-in strategies, AI-use catalog, sample bounds.",
    example: {
      wizard_steps: ["name", "protocols", "explore", "ai-use", "run"],
      strategies: EXPLORATION_STRATEGIES.map((strategy) => ({
        id: strategy.id,
        name: strategy.name,
        description: strategy.description,
      })),
      default_samples_per_strategy: 12,
      min_samples_per_strategy: 3,
      max_samples_per_strategy: 48,
      ai_use_catalog: [],
      default_checked: [],
      default_samples_per_ai_use: 6,
      min_samples_per_ai_use: 3,
      max_samples_per_ai_use: 12,
      protocols: [
        {
          id: AGENT_API_EXAMPLE_PROTOCOL_ID,
          name: "Linear systems",
          challenge: "Solve Ax = b",
          question_count: 1,
          real_session_count: 0,
        },
      ],
    },
    tools: ["get_knowledge_region_options"],
  },
  {
    id: "simulation_job",
    title: "simulation_job",
    kind: "response",
    summary:
      "202 body from create_knowledge_region / simulate_knowledge_region. One job to poll via get_knowledge_region_job. See Interpreting result fields.",
    example: {
      type: "job",
      job_id: AGENT_API_EXAMPLE_JOB_ID,
      family: "exploration",
      status: "queued",
      knowledge_region_id: AGENT_API_EXAMPLE_REGION_ID,
      follow_up_job_id: null,
      progress: [],
      cost_usd: 0,
      error: null,
      plan_cursor: 0,
      plan_length: 24,
    },
    tools: ["create_knowledge_region", "simulate_knowledge_region", "get_knowledge_region_job"],
  },
  {
    id: "knowledge_region",
    title: "knowledge_region",
    kind: "response",
    summary:
      "Region with clusters, strategies, AI-use clusters, and samples. No vectors. `model_versions` lists the region's centroid stats per Path model (default first, `is_default: true`); the other fields use the default model. See Interpreting result fields and /visualization-ideas.md.",
    example: {
      id: AGENT_API_EXAMPLE_REGION_ID,
      name: "Linear systems region",
      description: "region-simulation: 1 flows · Exploit-heavy · 12/strategy · 0 real",
      created_at: "2026-11-27T00:00:00.000Z",
      subject_count: 1,
      embedding_model_id: "flowcfg-v2.1-learned-d96",
      model_versions: MODEL_VERSIONS_EXAMPLE,
      protocols: [{ id: AGENT_API_EXAMPLE_PROTOCOL_ID, name: "Linear systems" }],
      strategies: [{ id: "exploit-heavy", name: "Exploit-heavy" }],
      samples_per_strategy: 12,
      simulated_count: 12,
      cohort_count: 0,
      analysis_count: 0,
      real_session_count: 0,
      clusters: [
        {
          id: "cluster_…",
          name: "Linear systems region · Exploit-heavy",
          strategy_id: "exploit-heavy",
          strategy_name: "Exploit-heavy",
          sample_count: 12,
          model_versions: MODEL_VERSIONS_EXAMPLE,
        },
      ],
      ai_use_clusters: [],
      samples: [
        {
          id: "emb_…",
          identity: "Simulated · Exploit-heavy",
          origin: "simulated",
          point_kind: "simulated",
          flow_id: AGENT_API_EXAMPLE_PROTOCOL_ID,
          run_id: "44444444-4444-4444-4444-444444444444",
          source: "simulated",
          cluster_id: "cluster_…",
          strategy_id: "exploit-heavy",
          strategy_name: "Exploit-heavy",
        },
      ],
    },
    tools: ["get_knowledge_region", "list_knowledge_regions"],
  },
  {
    id: "candidate",
    title: "knowledge_region_candidate",
    kind: "response",
    summary:
      "Closed metrics for one candidate in a named space (default path), computed in the default Path model. `model_versions` repeats the cluster distances under every stored Path model. Unsys distance, cluster L2, path and pairwise L2 — same fields for simulated runs and real learners. See Interpreting result fields and /visualization-ideas.md.",
    example: {
      knowledge_region_id: AGENT_API_EXAMPLE_REGION_ID,
      candidate_id: "learner-42",
      embedding_model_id: "flowcfg-v2.1-learned-d96",
      space: "path",
      dim: 96,
      clusters: [{ id: "cluster_…", strategy_id: "exploit-heavy", strategy_name: "Exploit-heavy" }],
      observations: [
        {
          id: "emb_…",
          created_at: "2026-11-27T00:00:00.000Z",
          flow_id: AGENT_API_EXAMPLE_PROTOCOL_ID,
          run_id: "44444444-4444-4444-4444-444444444444",
          nearest_cluster_id: "cluster_…",
          unsys: { distance: 0.4, excess: 0.1, steps: 3 },
          cluster_distances: [
            { cluster_id: "cluster_…", l2: 0.12, nearest: true, in_cluster: true },
          ],
        },
      ],
      unsys: { average: 0.4, observation_count: 1, scored_count: 1, flows: [] },
      path: { segments: [], span: null },
      pairwise: { observation_ids: ["emb_…"], matrix: [[0]] },
      model_versions: [
        {
          model_id: "flowcfg-v2.1-learned-d96",
          is_default: true,
          observations: [
            {
              id: "emb_…",
              nearest_cluster_id: "cluster_…",
              cluster_distances: [{ cluster_id: "cluster_…", l2: 0.12, nearest: true, in_cluster: true }],
            },
          ],
        },
        {
          model_id: "flowcfg-v1-d96",
          is_default: false,
          observations: [
            {
              id: "emb_…",
              nearest_cluster_id: "cluster_…",
              cluster_distances: [{ cluster_id: "cluster_…", l2: 0.19, nearest: true, in_cluster: true }],
            },
          ],
        },
      ],
    },
    tools: ["get_knowledge_region_candidate"],
  },
  {
    id: "uncertainty_model",
    title: "uncertainty_model",
    kind: "response",
    summary:
      "Reference Uncertain Systems uncertainty model (hidden-state tree) plus the candidate walk overlay. See Interpreting result fields.",
    example: {
      knowledge_region_id: AGENT_API_EXAMPLE_REGION_ID,
      candidate_id: "learner-42",
      observation_id: "emb_…",
      run_id: "44444444-4444-4444-4444-444444444444",
      identity: "learner-42",
      reference: {
        root_id: "linear-systems",
        hidden_states: [{ id: "linear-systems", title: "Linear systems", parent_id: null }],
      },
      mapped: { sequence: ["linear-systems", "row-reduce"], hidden_states: [] },
      overlay: { walk: ["linear-systems", "row-reduce"] },
    },
    tools: ["get_knowledge_region_uncertainty_model"],
  },
];

export function agentApiErrorEnvelope(error: AgentApiErrorDoc): {
  error: { code: string; message: string; details?: Record<string, unknown> };
} {
  return {
    error: error.details
      ? { code: error.code, message: error.message, details: error.details }
      : { code: error.code, message: error.message },
  };
}

export function errorsForTool(name: string): AgentApiErrorDoc[] {
  return AGENT_API_PUBLIC_ERRORS.filter(
    (error) => error.tools === "all" || error.tools.includes(name),
  );
}

export function schemasForTool(name: string): AgentApiSchemaDoc[] {
  return AGENT_API_SCHEMAS.filter((schema) => schema.tools.includes(name));
}

export function agentApiErrorSnippets(error: AgentApiErrorDoc): Array<{
  language: AgentApiExampleLanguage;
  label: string;
  code: string;
}> {
  const body = JSON.stringify(agentApiErrorEnvelope(error), null, 2);
  return [
    {
      language: "curl",
      label: "curl",
      code: `# HTTP ${error.status}\n${body}`,
    },
    {
      language: "javascript",
      label: "JavaScript",
      code: `if (!response.ok) {
  const payload = await response.json();
  // HTTP ${error.status}
  // payload.error.code === "${error.code}"
  console.error(payload);
  // ${body.replace(/\n/g, "\n  // ")}
}`,
    },
    {
      language: "python",
      label: "Python",
      code: `if not response.ok:
    payload = response.json()
    # HTTP ${error.status}
    # payload["error"]["code"] == "${error.code}"
    print(payload)
    # ${body.replace(/\n/g, "\n    # ")}`,
    },
  ];
}

export const AGENT_API_STRATEGY_CATALOG = EXPLORATION_STRATEGIES.map((strategy) => ({
  id: strategy.id,
  name: strategy.name,
  description: strategy.description,
  instructions: strategy.instructions,
}));

export const AGENT_API_STRATEGY_IDS = [...EXPLORATION_STRATEGY_IDS];

function fence(language: string, code: string): string {
  return `\`\`\`${language}\n${code}\n\`\`\``;
}

export function agentApiPathModelVersionsMarkdown(): string {
  return [
    "## Path model versions",
    "",
    "Uncertain Systems can store more than one Path model for the same session and the same knowledge region. Distances are only meaningful within one `model_id`. Do not compare a number from one model with a number from another, and do not infer how the representation is produced.",
    "",
    "Current models:",
    "",
    "- `flowcfg-v2.1-learned-d96` — the default (`is_default: true`). Top-level distance fields use this model.",
    "- `flowcfg-v1-d96` — the earlier model, still stored for regions and sessions that have it.",
    "",
    "There is no query parameter to choose a model. The only distance query remains `space=` (this API reads Path only).",
    "",
    "### What is unchanged",
    "",
    "Existing field names are unchanged. A client that ignores unknown fields still parses.",
    "",
    "`observations[].unsys.distance` (and `excess`, `steps`, `unsys.average`) come from the walk on the Uncertain Systems reference uncertainty model, not from a Path vector. Those values are the same under every Path model.",
    "",
    "### What is new or now default-model",
    "",
    "On list, get, and rename, the region includes `embedding_model_id` and `model_versions[]`. On get, each cluster (and AI-use cluster) also includes `model_versions[]`. Each entry has `model_id`, `is_default`, `dim`, `cosine_threshold`, `mean_radius`, and `subject_count`. The default model is first. Centroid vectors are not returned. Prefer the `model_versions` entry's `subject_count` over the top-level `subject_count` when they disagree.",
    "",
    "On `get_knowledge_region_candidate`, `embedding_model_id` is the default Path model. Top-level `path` and `pairwise`, and each observation's `cluster_distances` and `nearest_cluster_id`, are computed in that model. `model_versions[]` repeats, for each stored Path model, `observations[]` with `id`, `nearest_cluster_id`, and `cluster_distances` only (not `unsys`, `path`, or `pairwise`).",
    "",
    "If you stored cluster, path, or pairwise distances from before 2 December 2026, those were `flowcfg-v1-d96`. A fresh read now puts `flowcfg-v2.1-learned-d96` numbers in the top-level fields. To compare with earlier figures, use the `model_versions` entry whose `model_id` is `flowcfg-v1-d96`.",
  ].join("\n");
}

export function agentApiErrorsMarkdown(): string {
  const lines = [
    "## Error responses",
    "",
    "Nested envelope `{ error: { code, message, details? } }` on every Protocol API and Knowledge Regions API failure.",
    "",
  ];
  for (const error of AGENT_API_PUBLIC_ERRORS) {
    lines.push(`### \`${error.code}\` (HTTP ${error.status})`);
    lines.push("");
    lines.push(error.summary);
    lines.push("");
    lines.push(fence("json", JSON.stringify(agentApiErrorEnvelope(error), null, 2)));
    lines.push("");
    for (const snippet of agentApiErrorSnippets(error)) {
      lines.push(`#### ${snippet.label}`);
      lines.push("");
      lines.push(fence(snippet.language === "javascript" ? "javascript" : snippet.language, snippet.code));
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd();
}

export function agentApiSchemasMarkdown(): string {
  const lines = ["## Schemas", ""];
  for (const schema of AGENT_API_SCHEMAS) {
    lines.push(`### ${schema.title} (${schema.kind})`);
    lines.push("");
    lines.push(schema.summary);
    lines.push("");
    lines.push(`Used by: ${schema.tools.map((name) => `\`${name}\``).join(", ")}`);
    lines.push("");
    lines.push(fence("json", JSON.stringify(schema.example, null, 2)));
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

export function agentApiStrategiesMarkdown(): string {
  const lines = [
    "## Exploration strategies",
    "",
    "`create_knowledge_region` and `simulate_knowledge_region` take `strategy_ids` from this catalog. Call `get_knowledge_region_options` for the live list.",
    "",
  ];
  for (const strategy of AGENT_API_STRATEGY_CATALOG) {
    lines.push(`- \`${strategy.id}\` · **${strategy.name}**. ${strategy.description}`);
  }
  lines.push("");
  lines.push("### Custom strategies");
  lines.push("");
  lines.push(
    "Pass `custom_strategies` as a prompt string, `{ prompt }`, or `{ name, prompt }`. `instructions` is an alias of `prompt`. Custom walks are included even when `strategy_ids` omits the generated `custom-<slug>-<tag>` id.",
  );
  lines.push("");
  lines.push(
    fence(
      "json",
      JSON.stringify(
        {
          strategy_ids: ["exploit-heavy"],
          custom_strategies: [
            { prompt: "Ask more questions before you commit to an answer." },
            "Stay on substitution and do not switch methods.",
          ],
        },
        null,
        2,
      ),
    ),
  );
  return lines.join("\n").trimEnd();
}

function schemaExample(id: string): unknown {
  return AGENT_API_SCHEMAS.find((schema) => schema.id === id)?.example ?? null;
}

function successStatus(name: string): number {
  if (name === "create_protocol" || name === "upload_protocol_file") return 201;
  if (name === "create_knowledge_region" || name === "simulate_knowledge_region") return 202;
  return 200;
}

function pathParams(path: string): string[] {
  return [...path.matchAll(/\{([a-z_]+)\}/g)].map((match) => match[1]!);
}

function isPublicArgName(name: string): boolean {
  return !/[A-Z]/.test(name) && !name.startsWith("xai_");
}

type JsonSchemaNode = {
  type?: unknown;
  description?: unknown;
  enum?: unknown;
  minimum?: unknown;
  maximum?: unknown;
  properties?: Record<string, unknown>;
  required?: unknown;
  items?: unknown;
  anyOf?: unknown;
};

function schemaTypeLabel(spec: JsonSchemaNode): string {
  const parts: string[] = [];
  if (typeof spec.type === "string") parts.push(spec.type);
  else if (Array.isArray(spec.type)) {
    parts.push(spec.type.filter((value) => typeof value === "string").join(" | "));
  }
  if (Array.isArray(spec.enum)) parts.push(`one of ${spec.enum.map(String).join(", ")}`);
  if (typeof spec.minimum === "number") parts.push(`min ${spec.minimum}`);
  if (typeof spec.maximum === "number") parts.push(`max ${spec.maximum}`);
  if (Array.isArray(spec.anyOf)) parts.push("string or object");
  return parts.join(", ");
}

function flattenPublicSchemaArgs(
  properties: Record<string, unknown> | undefined,
  required: readonly string[] = [],
  prefix = "",
): Array<{ path: string; required: boolean; type: string; desc: string }> {
  if (!properties) return [];
  const rows: Array<{ path: string; required: boolean; type: string; desc: string }> = [];
  for (const [name, raw] of Object.entries(properties)) {
    if (!isPublicArgName(name)) continue;
    const spec = raw && typeof raw === "object" ? (raw as JsonSchemaNode) : {};
    const path = prefix ? `${prefix}.${name}` : name;
    rows.push({
      path,
      required: required.includes(name),
      type: schemaTypeLabel(spec),
      desc: typeof spec.description === "string" ? spec.description.trim() : "",
    });
    if (spec.properties) {
      const nestedRequired = Array.isArray(spec.required)
        ? spec.required.filter((value): value is string => typeof value === "string")
        : [];
      rows.push(...flattenPublicSchemaArgs(spec.properties, nestedRequired, path));
    }
    const items = spec.items;
    if (items && typeof items === "object") {
      const item = items as JsonSchemaNode;
      if (item.properties) {
        const nestedRequired = Array.isArray(item.required)
          ? item.required.filter((value): value is string => typeof value === "string")
          : [];
        rows.push(...flattenPublicSchemaArgs(item.properties, nestedRequired, `${path}[]`));
      }
      if (Array.isArray(item.anyOf)) {
        for (const branch of item.anyOf) {
          if (!branch || typeof branch !== "object") continue;
          const obj = branch as JsonSchemaNode;
          if (!obj.properties) continue;
          const nestedRequired = Array.isArray(obj.required)
            ? obj.required.filter((value): value is string => typeof value === "string")
            : [];
          rows.push(...flattenPublicSchemaArgs(obj.properties, nestedRequired, `${path}[]`));
        }
      }
    }
  }
  return rows;
}

function publicJsonSchema(node: unknown): unknown {
  if (node == null || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map(publicJsonSchema);
  const obj = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === "properties" && value && typeof value === "object" && !Array.isArray(value)) {
      const props: Record<string, unknown> = {};
      for (const [name, spec] of Object.entries(value as Record<string, unknown>)) {
        if (!isPublicArgName(name)) continue;
        props[name] = publicJsonSchema(spec);
      }
      out.properties = props;
      continue;
    }
    if (key === "required" && Array.isArray(value)) {
      out.required = value.filter(
        (name): name is string => typeof name === "string" && isPublicArgName(name),
      );
      continue;
    }
    out[key] = publicJsonSchema(value);
  }
  return out;
}

function responseExampleForTool(name: string): unknown {
  const protocol = schemaExample("protocol");
  const region = schemaExample("knowledge_region");
  const job = schemaExample("simulation_job");
  const listed = {
    id: AGENT_API_EXAMPLE_REGION_ID,
    name: "Linear systems region",
    description: "region-simulation: 1 flows · Exploit-heavy · 12/strategy · 0 real",
    subject_count: 1,
    created_at: "2026-11-27T00:00:00.000Z",
    embedding_model_id: "flowcfg-v2.1-learned-d96",
    model_versions: MODEL_VERSIONS_EXAMPLE,
  };
  switch (name) {
    case "list_protocols":
      return { protocols: [protocol] };
    case "create_protocol":
    case "get_protocol":
    case "update_protocol":
      return { protocol };
    case "delete_protocol":
      return { deleted: true, protocol_id: AGENT_API_EXAMPLE_PROTOCOL_ID };
    case "upload_protocol_file":
      return {
        artifact: { name: "brief.pdf", mime_type: "application/pdf", file_id: "file_…" },
        file_id: "file_…",
        name: "brief.pdf",
        mime_type: "application/pdf",
      };
    case "generate_protocol_unsys_seed":
      return { model: schemaExample("answers_model_seed"), answers_model_seed: schemaExample("answers_model_seed") };
    case "get_protocol_url":
      return schemaExample("protocol_url");
    case "list_knowledge_regions":
      return { knowledge_regions: [listed] };
    case "get_knowledge_region_options":
      return schemaExample("knowledge_region_options");
    case "create_knowledge_region":
    case "simulate_knowledge_region":
    case "get_knowledge_region_job":
      return job;
    case "get_knowledge_region":
      return region;
    case "update_knowledge_region":
      return listed;
    case "delete_knowledge_region":
      return { id: AGENT_API_EXAMPLE_REGION_ID, deleted_ids: [AGENT_API_EXAMPLE_REGION_ID] };
    case "get_knowledge_region_run":
      return {
        knowledge_region_id: AGENT_API_EXAMPLE_REGION_ID,
        run_id: AGENT_API_EXAMPLE_RUN_ID,
        identity: "Simulated · Exploit-heavy",
        protocol_id: AGENT_API_EXAMPLE_PROTOCOL_ID,
      };
    case "get_knowledge_region_candidate":
      return schemaExample("candidate");
    case "get_knowledge_region_uncertainty_model":
      return schemaExample("uncertainty_model");
    default:
      return null;
  }
}

export function agentApiEndpointExamplesMarkdown(
  tools: readonly AgentToolSurfaceEntry[] = AGENT_TOOL_SURFACE,
): string {
  const lines = [
    "## Endpoints",
    "",
    "Each public tool has REST and MCP parity. REST bodies are snake_case. MCP arguments match the REST fields plus `organization_id`. Examples are curl, JavaScript (`fetch`), and Python (`requests`).",
    "",
  ];
  for (const tool of tools) {
    const mcp = MCP_EVIDENCE_TOOLS.find((entry) => entry.name === tool.name);
    const req = agentApiRequestExample(tool);
    const params = pathParams(tool.rest.path);
    const schemas = schemasForTool(tool.name);
    const errors = errorsForTool(tool.name);
    const status = successStatus(tool.name);
    lines.push(`### ${tool.name}`);
    lines.push("");
    lines.push(`- **MCP:** \`${tool.name}\``);
    lines.push(`- **REST:** \`${tool.rest.method} ${tool.rest.path}\``);
    lines.push(
      `- **Family:** ${tool.family === "protocol" ? "Protocol API" : "Knowledge Regions API"}`,
    );
    lines.push(`- **Scope:** \`${tool.scope}\``);
    lines.push(`- **Auth:** \`Authorization: Bearer <api_key>\``);
    lines.push(`- **Success:** HTTP ${status}`);
    lines.push("");
    lines.push(tool.summary);
    lines.push("");
    if (mcp?.description) {
      lines.push(mcp.description);
      lines.push("");
    }
    if (params.length) {
      lines.push("**Path parameters**");
      lines.push("");
      for (const name of params) {
        lines.push(`- \`${name}\` (string, required)`);
      }
      lines.push("");
    }
    const queryKeys = Object.keys(req.query);
    if (queryKeys.length) {
      lines.push("**Query**");
      lines.push("");
      for (const key of queryKeys) {
        lines.push(`- \`${key}\`${key === "organization_id" ? " (required; also JSON body or `X-Organization-Id`)" : ""}`);
      }
      lines.push("");
    }
    if (req.body) {
      lines.push("**JSON body**");
      lines.push("");
      lines.push(fence("json", JSON.stringify(req.body, null, 2)));
      lines.push("");
    } else if (tool.rest.method !== "GET" && tool.rest.method !== "DELETE") {
      lines.push("**JSON body:** none besides `organization_id` when sent in the body.");
      lines.push("");
    }
    const properties = mcp?.inputSchema.properties ?? {};
    const required = mcp?.inputSchema.required ?? [];
    const publicArgs = flattenPublicSchemaArgs(properties, required);
    if (publicArgs.length) {
      lines.push("**MCP / REST arguments**");
      lines.push("");
      for (const arg of publicArgs) {
        const bits = [arg.required ? "required" : "optional", arg.type].filter(Boolean);
        lines.push(
          `- \`${arg.path}\` (${bits.join(", ")}${arg.desc ? ` · ${arg.desc}` : ""})`,
        );
      }
      lines.push("");
    }
    if (mcp?.inputSchema) {
      lines.push("**Input JSON Schema**");
      lines.push("");
      lines.push(fence("json", JSON.stringify(publicJsonSchema(mcp.inputSchema), null, 2)));
      lines.push("");
    }
    if (schemas.length) {
      lines.push("**Schemas**");
      lines.push("");
      for (const schema of schemas) {
        lines.push(`#### ${schema.title} (${schema.kind})`);
        lines.push("");
        lines.push(schema.summary);
        lines.push("");
        lines.push(fence("json", JSON.stringify(schema.example, null, 2)));
        lines.push("");
      }
    }
    const response = responseExampleForTool(tool.name);
    if (response) {
      lines.push(`**Response** (HTTP ${status})`);
      lines.push("");
      lines.push(fence("json", JSON.stringify(response, null, 2)));
      lines.push("");
    }
    if (errors.length) {
      lines.push("**Errors**");
      lines.push("");
      for (const error of errors) {
        lines.push(`- \`${error.code}\` · HTTP ${error.status} · ${error.summary}`);
      }
      lines.push("");
    }
    lines.push("**Examples**");
    lines.push("");
    for (const snippet of agentApiExampleSnippets(tool)) {
      lines.push(`#### ${snippet.label}`);
      lines.push("");
      const lang =
        snippet.language === "javascript"
          ? "javascript"
          : snippet.language === "python"
            ? "python"
            : "bash";
      lines.push(fence(lang, snippet.code));
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd();
}

export function agentApiResultInterpretationMarkdown(): string {
  return `## Interpreting result fields

Same field names for **simulated runs** and **real learners**. Simulated points are exploration-strategy walks and optional AI-use catalog walks. Real points are people who opened a protocol. Neither set is a verdict about acceptable AI use: each institution decides that. These numbers describe how a walk broke the problem down relative to the Uncertain Systems reference uncertainty model, and how close that walk sits to simulated clusters. They are **not** a detector, a character sketch, or a claim that someone used a tool they were not allowed to use.

Figures: \`/visualization-ideas.md\`. Path model catalog, default id, and \`model_versions\` shape: **Path model versions** in this file (do not mix L2 across models).

Do not infer how the Path representation is produced. Use the published numbers as distances in the named space and \`model_id\`.

### Path model vs unsys

- Default \`embedding_model_id\` is \`${FLOW_EMBEDDING_MODEL_ID}\`. Older rows may still carry \`flowcfg-v1-d96\`. Read the field; do not assume one id.
- **Cluster L2, \`path.segments\` / \`path.span\`, and \`pairwise.matrix\` are only comparable within one \`model_id\`.** Top-level candidate distances use the default model. \`model_versions[]\` repeats \`nearest_cluster_id\` and \`cluster_distances\` under each stored Path model (\`model_id\`, \`is_default\`). Never subtract an L2 from v1 from an L2 from v2.1.
- **\`unsys.*\` is independent of Path model.** It comes from the walk on the Uncertain Systems reference uncertainty model (priced hidden-state tree), not from Path L2. It can be compared across Path model ids.

### What “closer” means

- **Uncertain Systems reference uncertainty model** — the authored hidden-state tree for the protocol (\`answers_model_seed\` / \`uncertainty_model\`). \`get_knowledge_region_uncertainty_model\` returns that tree as \`reference\` and the walk as \`mapped.sequence\` / \`overlay.walk\`.
- **\`observations[].unsys.distance\`** — mean extra cost of the walk versus the cheapest outgoing edge at each step on that tree: \`excess / max(1, steps)\` when a projected policy exists. **Lower is closer** to the reference breakdown. \`0\` means every recorded step matched the cheapest prepared edge. The value is **≥ 0** and **not** clipped to \`[0, 1]\`; it grows with how much dearer the chosen edges were. \`null\` means that observation has no projected policy (do not treat null as zero).
- **\`observations[].unsys.excess\`** — sum of (chosen edge price − cheapest outgoing price) over recorded steps. **≥ 0**. Same units as edge \`price\` on the tree.
- **\`observations[].unsys.steps\`** — how many hidden states were taken on that walk. Integer **≥ 0**. Distance divides excess by \`max(1, steps)\`, so a one-step miss and a long slightly-dear walk can share a similar distance for different reasons. Read distance **with** excess and steps.
- **\`unsys.average\`** — mean of finite \`observations[].unsys.distance\` values for this candidate. \`null\` when none are finite.
- **\`unsys.observation_count\`** — number of observations in this payload (including those with \`unsys.distance: null\`).
- **\`unsys.scored_count\`** — number of observations that have a finite \`unsys.distance\`. Compare \`scored_count\` to \`observation_count\` before averaging.
- **\`unsys.flows[]\`** — the same unsys fields grouped by \`flow_id\` (protocol). Use when a region spans more than one protocol.

These unsys fields are **the same construction** for a simulated identity (for example \`Simulated · Exploit-heavy\`) and for a real \`candidate_id\`. A simulated exploit-heavy walk can sit far from the reference; a person can sit near it. Distance to the reference is **not** membership in an AI-use cluster.

### Distances to simulated clusters

\`get_knowledge_region_candidate\` measures L2 only against **exploration-strategy** clusters (\`clusters\`: exploit-heavy, information-seeking, novelty-seeking, balanced, narrow-and-deep, and custom strategy clusters). It does **not** emit L2 to \`ai_use_clusters\`. Catalog ids such as \`grok-low\` live on the region as \`ai_use_clusters\`, with samples tagged \`point_kind: "ai_use"\`. The public candidate body does not include vectors, so you cannot recompute AI-use L2 from it.

- **\`clusters[]\`** — \`id\`, \`strategy_id\`, \`strategy_name\` for exploration clusters in this region.
- **\`observations[].cluster_distances[]\`** — one row per exploration cluster, sorted by **\`l2\` ascending**, in the **default** Path model.
  - **\`l2\`** — Euclidean L2 in the returned space (\`space: "path"\`, \`dim\` as published) between this observation and that cluster’s centroid **for this \`embedding_model_id\`**. **Lower is closer** to how that simulated strategy tends to break the problem down. For unit-length vectors the geometric range is about **0–2**; treat values as comparable **inside one region and one \`model_id\`**, not as a universal scale.
  - **\`nearest\`** — \`true\` on the smallest \`l2\` (the first row after the sort). Exactly one row is marked when any distances exist.
  - **\`in_cluster\`** — \`true\` when the observation sits inside that cluster’s cosine neighborhood of its centroid. Nearest can be true while \`in_cluster\` is false (closest cluster, still outside the neighborhood). Several rows may have \`in_cluster: true\`.
- **\`observations[].nearest_cluster_id\`** — \`cluster_id\` of the nearest row, or \`null\` if no cluster centroid could be measured.
- **\`model_versions[]\`** — same observation ids with \`cluster_distances\` / \`nearest_cluster_id\` under each stored \`model_id\`. Pick one \`model_id\` and stay there.

Ties: equal \`l2\` keeps the earlier cluster after the L2 sort (cluster list order is strategy name). Do not invent a second-nearest as “also nearest.”

**Reading unsys and cluster L2 together**

| Pattern | Reading |
| :--- | :--- |
| Low \`unsys.distance\`, nearest cluster = information-seeking or balanced | Walk stayed near the reference breakdown and resembled a thorough simulated exploration. |
| Low \`unsys.distance\`, nearest = exploit-heavy | Walk still tracked cheap prepared edges, with little simulated foraging. That can be strong command of the intended path, not a problem by itself. |
| High \`unsys.distance\`, nearest = novelty-seeking | Walk paid dearer edges and resembled simulated novelty. The person may have explored off the prepared policy. |
| High \`unsys.distance\`, far from every cluster (\`in_cluster\` all false, large L2) | Breakdown matches neither the reference policy nor the simulated strategy clouds. Inspect \`get_knowledge_region_uncertainty_model\` walk vs \`reference\`. |
| Real learner L2 similar to an \`ai_use\` sample’s identity on the region list | **Not** proof of tool use. AI-use simulations are one more comparison cloud. The professor’s question is whether the learner did the thinking the protocol asked for (unsys + the walk), not whether a cloud is nearby. |

### Other candidate fields

- **\`knowledge_region_id\`**, **\`candidate_id\`** — region and identity queried. \`candidate_id\` matches \`samples[].identity\` (real label or simulated label).
- **\`space\`** — this client returns \`"path"\` even if you pass another \`space\` query. \`dim\` is published on the payload (96 for current Path models).
- **\`observations[].id\`** — observation id (\`emb_…\`). **\`created_at\`** — timestamp; observations are ordered by time then id.
- **\`observations[].flow_id\`** — protocol id. **\`observations[].run_id\`** — pass to \`get_knowledge_region_run\` and optional \`run_id\` on the uncertainty-model call.
- **\`path.segments[]\`** — consecutive-in-time L2 (\`from_id\`, \`to_id\`, \`l2\`) between this candidate’s observations **in the default Path model**. Empty when fewer than two observations.
- **\`path.span\`** — L2 from the first observation to the last, or \`null\`.
- **\`pairwise.observation_ids\`** / **\`pairwise.matrix\`** — square L2 matrix among this candidate’s observations; diagonal is \`0\`. Missing geometry becomes \`0\` (not a signal). Same model-id rule as cluster L2.

The candidate body is **closed**: no vectors, no other people’s points, no proof-of-work, no transcripts. Unknown \`candidate_id\` still returns HTTP 200 with empty \`observations\`.

### Region list fields (\`get_knowledge_region\`)

Use these to know **what** you are comparing, then load distances from \`get_knowledge_region_candidate\`.

- **\`embedding_model_id\`** / **\`model_versions\`** — default Path model and per-model centroid stats. See **Path model versions**.
- **\`clusters\`** — exploration-strategy clouds. \`sample_count\` is how many simulated exploration samples sit in that cluster. Clusters may include their own \`model_versions\`.
- **\`ai_use_clusters\`** — optional AI-use catalog clouds. \`strategy_id\` here is a catalog id (for example \`grok-low\`); \`strategy_name\` is the catalog display name. These are **not** in \`cluster_distances\`.
- **\`samples[]\`**
  - **\`origin\`**: \`"simulated"\` or \`"human"\`.
  - **\`point_kind\`**: \`"simulated"\` (exploration strategy), \`"ai_use"\` (AI-use catalog), \`"cohort"\` (named reference people), \`"analysis"\` (other human overlay).
  - **\`cluster_id\`**, **\`strategy_id\`**, **\`strategy_name\`** — filled for simulated exploration and AI-use samples; human samples typically have \`cluster_id: null\` on this list (nearest cluster is on the candidate payload).
  - **\`run_id\`**, **\`flow_id\`**, **\`identity\`**, **\`source\`**.
- **\`simulated_count\`** — samples with \`point_kind === "simulated"\` (exploration, not AI-use).
- **\`cohort_count\`** / **\`analysis_count\`** — human overlays by \`point_kind\`.
- **\`real_session_count\`** — samples with \`origin === "human"\`.
- **\`samples_per_strategy\`**, **\`strategies\`**, **\`protocols\`**, **\`subject_count\`**.

No vectors on this payload. Do not treat cluster membership on the sample list as a substitute for \`unsys.distance\`.

### Jobs, runs, uncertainty-model overlay

**\`simulation_job\`** (\`create_knowledge_region\`, \`simulate_knowledge_region\`, \`get_knowledge_region_job\`): \`type: "job"\`; \`family\` \`"exploration"\` or \`"ai_use"\`; \`status\` one of \`"queued"\`, \`"running"\`, \`"done"\`, \`"failed"\`; \`plan_cursor\` / \`plan_length\` progress; \`cost_usd\`; \`error\`. Create/simulate enqueue **one** job to poll until \`done\` or \`failed\` (the host runs the samples as a single job). \`follow_up_job_id\` may still be present when a follow-on family is chained. Do not read clusters until the job you care about is \`done\`.

**\`get_knowledge_region_run\`** (actual body): \`knowledge_region_id\`, \`run_id\`, \`pow\` (indexed proof-of-work rows), \`transcripts\`, \`speech\`, \`record\` (\`sample_count\`, \`shown_count\`, \`truncated\`, \`streams\`, \`files\`, \`rollup\`). No person audio or video. Use to **see the work**; do not replace unsys/cluster distances with a transcript keyword hunt.

**\`uncertainty_model\`**: \`reference\` (tree: \`root_id\`, \`hidden_states\` with \`parent_id\`, titles, priced \`edges\`); \`mapped.sequence\` / \`mapped.hidden_states\` (walk as stored); \`overlay.walk\` and overlay hidden states (\`visited\`, \`sequence\`). Optional query \`run_id\`. This is the qualitative companion to \`unsys.distance\`: which hidden states were taken, not only how dear they were.

### Caveats (simulated and real)

- Small \`samples_per_strategy\` (minimum 3) makes centroids jumpy; wait for the job \`status: "done"\` and prefer the region’s configured sample counts (default 12 exploration, 6 AI-use).
- Custom strategies and catalog rows create extra clouds. A “nearest cluster” is always nearest of **those that exist**, not of every possible pedagogy.
- \`include_human_data\` overlays real sessions on the same region; it does not change how unsys distance is defined.
- Empty observations: the identity is unknown in this region, not a zero distance.
- Do not convert L2 or unsys distance into a percentage, a grade, or an “AI probability.”
`;
}

export function protocolApiSkillMarkdown(): string {
  const tools = AGENT_TOOL_SURFACE.map((tool) => `\`${tool.name}\``).join(", ");
  return `---
name: protocol-api
description: Create, list, update, and delete Uncertain Systems knowledge verification protocols, protocol settings, and knowledge regions over REST (/api/v3/protocols, /api/v3/protocol-settings, /api/v3/knowledge-regions) and MCP (POST /api/mcp).
---

# Uncertain Systems Protocol API skill

Use this skill when ChatGPT, Claude, or another agent should authorize against Uncertain Systems and **manage knowledge verification protocols**, **protocol settings**, or **knowledge regions**.

Public agent families:

1. **Protocol API** — \`GET/POST /api/v3/protocols\`, \`GET/PATCH/DELETE /api/v3/protocols/{protocol_id}\`, \`GET /api/v3/protocols/{protocol_id}/url\`, \`POST /api/v3/protocols/files\`, \`POST /api/v3/protocols/unsys-seed\`, \`GET/POST /api/v3/protocols/{protocol_id}/links\`, \`DELETE /api/v3/protocols/{protocol_id}/links/{link_id}\`, \`POST /api/v3/protocols/{protocol_id}/prepare-board\`. Create with \`create_protocol\` using one Author source: written \`challenge\` (The Protocol Challenge; optional \`exact_problem_on_canvas\`), files (challenge generated when a learner opens), or \`opening_canvas_scene\`. Protocols are independent. Do not send \`kind\`. \`get_protocol_url\` returns the public \`/v/{token}\` launch URL. Pass \`identity\` (or \`id\`) to prepopulate the participant ID so the protocol does not ask for it. \`prepare_protocol_board\` returns a human \`/prepare/{token}\` URL — hand that URL to the user; do not invent board pixels.
2. **Protocol settings** — \`GET/POST /api/v3/protocol-settings\`, \`GET/PATCH/DELETE /api/v3/protocol-settings/{id}\`, \`POST/DELETE /api/v3/protocol-settings/{id}/assets\`, \`POST /api/v3/protocol-settings/{id}/preview\`. Paintable parts only. **Do not send \`prompt\`**. Optional \`preset\`: \`dark\` | \`light\` | \`high_contrast\`. Field map: \`style.tokens.background\` rail fill; \`panel\` inner panels; \`border\` hairline; \`text\` labels; \`muted\` secondary tabs; \`accent\` selected tabs / Exit; \`overlay\` tint over the topic-card still; \`style.canvas.background\` board fill; \`style.canvas.stroke\` default ink; \`style.canvas.zen_mode\` hide Excalidraw chrome; \`style.canvas.grid_mode\` grid on open; \`style.background_image\` topic-card still URL. Colors: hex (\`#rgb\` / \`#rrggbb\` / \`#rrggbbaa\`) or \`rgb()\` / \`rgba()\`. \`preview_protocol_setting\` returns a human \`/preview/{token}\` URL.
3. **Knowledge Regions API** — \`GET/POST /api/v3/knowledge-regions\`, \`GET /api/v3/knowledge-regions/options\`, \`GET/PATCH/DELETE /api/v3/knowledge-regions/{knowledge_region_id}\`, \`POST /api/v3/knowledge-regions/{knowledge_region_id}/simulation\`, \`GET /api/v3/knowledge-regions/jobs/{job_id}\`, \`GET /api/v3/knowledge-regions/{knowledge_region_id}/runs/{run_id}\`, \`GET /api/v3/knowledge-regions/{knowledge_region_id}/candidates/{candidate_id}\`, \`GET /api/v3/knowledge-regions/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model\`. Create takes protocols, exploration strategies, and optional AI-use simulation. How to read unsys distance, cluster L2, and related fields: **Interpreting result fields** below. Figures: \`/visualization-ideas.md\`. Path models: **Path model versions**.

**Skill file:** \`/skill.md\`
**Visualization ideas:** \`/visualization-ideas.md\`
**Human docs:** \`/docs/proof-of-work-api\`
**Base URL:** \`https://uncertain.systems\` (or your self-hosted origin)
**MCP:** \`POST /api/mcp\` with \`Authorization: Bearer <api_key>\`

Bearer access is a valid active key plus membership in the requested org. There is no plan gate.

**\`organization_id\` is required** on every protocol and knowledge-region call (users belong to multiple orgs). REST: body, query, or header \`X-Organization-Id\`. MCP: tool argument \`organization_id\`. Missing → \`400\` \`organization_id_required\`.

---

## Authentication

\`\`\`http
Authorization: Bearer <api_key>
Content-Type: application/json
\`\`\`

| Key type | Prefix | Created via |
|----------|--------|-------------|
| Organization member | \`sk_\` | Operator provision, or \`POST /api/v3/pow/keys\` with an existing key |

Each key is a single full-access token.

**Rate limit:** 120 requests per minute per key. Exceeded → \`429\` with \`error.code = "rate_limit_exceeded"\`.

---

## MCP

\`\`\`http
POST /api/mcp (Authorization: Bearer <api_key>)
Content-Type: application/json
\`\`\`

\`\`\`json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }
\`\`\`

**Tools (parity with REST):**

${tools}

**Partner agents:** \`list_protocols\`, then \`upload_protocol_file\` (optional) → \`generate_protocol_unsys_seed\` (optional) → \`create_protocol\` → \`prepare_protocol_board\` (hand the URL to a human) → \`get_protocol\` → \`get_protocol_url\` → \`update_protocol\`. Use \`delete_protocol\` when a protocol should be removed. Looks: \`create_protocol_setting\` (tokens / preset / uploaded still) → \`preview_protocol_setting\` (hand the URL to a human) → \`update_protocol\` with \`protocol_setting_id\`. Regions: \`get_knowledge_region_options\` → \`create_knowledge_region\` → \`get_knowledge_region_job\` → \`get_knowledge_region\`. Render a learner with \`get_knowledge_region_candidate\`.

---

## Checklist

1. \`list_protocols\` — knowledge verification protocols owned by this key
2. \`upload_protocol_file\` for Protocol Challenge context files (PDF, text, image)
3. \`generate_protocol_unsys_seed\` from The Protocol Challenge and artifacts (or pass \`answers_model_seed\` / \`generate_unsys\` on create)
4. \`create_protocol\` with \`challenge\`. Choose one Author source: \`challenge\` (optional \`exact_problem_on_canvas\`), \`artifacts\` (\`generate_problem_on_open\` — a new challenge when a learner opens), or \`opening_canvas_scene\` (or mint \`prepare_protocol_board\` and let a human draw). Also \`enforced_channels\`, \`answers_model_seed\`, \`duration_minutes\`. Do not send \`kind\`.
5. \`prepare_protocol_board\` — return the \`/prepare/{token}\` URL to the user
6. \`get_protocol\`
7. \`get_protocol_url\` — public launch URL. Query \`identity\` (aliases \`id\`, \`candidate_id\`) to skip Identify yourself
8. \`create_protocol_setting\` with paintable parts or \`preset\`. Never send \`prompt\`. \`preview_protocol_setting\` returns a human URL
9. \`update_protocol\`
10. \`delete_protocol\` when a protocol should be removed
11. \`get_knowledge_region_options\` — protocols, exploration strategies, AI-use catalog, sample bounds
12. \`create_knowledge_region\` with \`name\`, \`protocol_ids\`, \`strategy_ids\` (${AGENT_API_STRATEGY_IDS.join(", ")}). Optional \`custom_strategies\` as a prompt string or \`{ prompt }\`, \`samples_per_strategy\`, \`include_human_data\`, \`ai_use_catalog_ids\`, \`samples_per_ai_use\`
13. \`get_knowledge_region_job\` while status is \`queued\` or \`running\`
14. \`get_knowledge_region\` — clusters, strategies, AI-use clusters, samples
15. \`get_knowledge_region_run\` with \`run_id\` from a sample
16. \`get_knowledge_region_candidate\` with \`knowledge_region_id\` and \`candidate_id\` (optional \`space\`)
17. \`get_knowledge_region_uncertainty_model\` for the hidden-state walk overlay

Do not call \`start_session\`, \`upload_proof_of_work\`, or \`end_session\`. Those tools are not on the public catalog.

${agentApiPathModelVersionsMarkdown()}

${agentApiErrorsMarkdown()}

${agentApiSchemasMarkdown()}

${agentApiStrategiesMarkdown()}

${agentApiResultInterpretationMarkdown()}

${agentApiEndpointExamplesMarkdown()}
`;
}

export function protocolApiSkillCatalogForGenerators(): string {
  return [
    "Include these catalog sections verbatim in the skill.md:",
    agentApiPathModelVersionsMarkdown(),
    agentApiErrorsMarkdown(),
    agentApiSchemasMarkdown(),
    agentApiStrategiesMarkdown(),
    agentApiResultInterpretationMarkdown(),
  ].join("\n\n");
}
