/**
 * Persist goes over HTTP. Tests intercept POST /v1/embed with a SHA-256
 * stand-in and POST /v1/uncertainty-models with a scripted tree.
 * This is not the production Path encoder. Path is hashed from
 * genModel + projectedPolicy only. Extra channels stay independent; the
 * Uncertain Systems client does not mix them.
 */
import { createHash } from "node:crypto";
import {
  FLOW_EMBEDDING_DIM,
  FLOW_EMBEDDING_MODEL_ID,
  recoverFlowEmbeddingRaw,
  type FlowEmbeddingChannelVectors,
} from "@/lib/flow-embedding";
import { l2Normalize } from "@/lib/knowledge-config/math";

process.env.FLOWCFG_EMBEDDINGS_BASE_URL ||= "http://flowcfg-embeddings.test";
process.env.FLOWCFG_EMBEDDINGS_API_KEY ||= "sk-test-flowcfg";

const origin = String(process.env.FLOWCFG_EMBEDDINGS_BASE_URL).replace(/\/+$/, "");
const originalFetch = globalThis.fetch.bind(globalThis);

function unitFromSeed(seed: string): number[] {
  const digest = createHash("sha256").update(seed).digest();
  const values = Array.from({ length: FLOW_EMBEDDING_DIM }, (_, i) => {
    const b = digest[i % digest.length]!;
    return (b / 255) * 2 - 1 + (i + 1) * 1e-4;
  });
  return l2Normalize(values);
}

function stubHostEmbedding(rawInput: unknown, model: string): {
  embedding: number[];
  channel_vectors: FlowEmbeddingChannelVectors;
} {
  const recovered = recoverFlowEmbeddingRaw(rawInput);
  // Each Path model gets its own deterministic space, so tests catch cross-model mixing.
  const path = unitFromSeed(
    `path:${model === "flowcfg-v1-d96" ? "" : `${model}:`}${JSON.stringify({
      genModel: recovered?.genModel ?? null,
      projectedPolicy: recovered?.projectedPolicy ?? null,
    })}`,
  );
  const channel_vectors: FlowEmbeddingChannelVectors = { path };
  return { embedding: path, channel_vectors };
}

function scriptedUncertaintyModel(problem: string) {
  const title = problem.trim() || "This chapter";
  return {
    chapterTitle: title,
    rootId: "root",
    focusId: "root",
    step: 0,
    boardNotes: [{ key: "root", text: `${title} is open.` }],
    branches: [
      {
        id: "root",
        parentId: null,
        title,
        question: `What still has to hold about ${title}?`,
        territory: title,
        observation: `${title} is open.`,
        depth: 0,
        status: "open",
        edges: [{ toId: "c1", price: 12 }],
      },
      {
        id: "c1",
        parentId: "root",
        title: "First region",
        question: "What would you not trust yourself to answer in the first region?",
        territory: "First region of the field.",
        observation: "The first region is open on the board.",
        depth: 1,
        status: "open",
        edges: [],
      },
    ],
  };
}

const storedUncertaintyModels = new Map<string, ReturnType<typeof scriptedUncertaintyModel>>();

type StubCatalogProblem = {
  id: string;
  slug: string;
  title: string;
  statement: string;
  tags: string[];
  starting_canvas: unknown;
  visibility: "org" | "public" | "key";
  published_version: number | null;
  draft: {
    exists: boolean;
    title: string;
    statement: string;
    tags: string[];
    starting_canvas: unknown;
    updated_at: number;
    base_version: number | null;
    content_hash: string;
    differs_from_published: boolean;
  } | null;
  versions: Array<{
    version: number;
    title: string;
    is_correction: boolean;
    content_hash: string;
    published_at?: number;
  }>;
  references: Array<{ id: string; reference_source: "reference" | "generated"; title: string; created_at: number }>;
  tree: ReturnType<typeof scriptedUncertaintyModel> | null;
  labelled: Array<Record<string, unknown>>;
  published: boolean;
};

const stubCatalogProblems = new Map<string, StubCatalogProblem>();

function seedStubCatalog() {
  if (stubCatalogProblems.has("rprob_stub_ready")) return;
  stubCatalogProblems.set("rprob_stub_ready", {
    id: "rprob_stub_ready",
    slug: "pi-201-p-sick-given-positive",
    title: "PI-201 · P(sick | +)",
    statement:
      "1% of people have the disease. The test finds it 90% of the time when someone is sick, and gives a false positive 5% of the time when someone is healthy. If a person tests positive, what is P(sick | +)?",
    tags: ["bayes"],
    starting_canvas: null,
    visibility: "public",
    published_version: 1,
    draft: null,
    versions: [
      {
        version: 1,
        title: "PI-201 · P(sick | +)",
        is_correction: false,
        content_hash: "h1",
        published_at: Date.now(),
      },
    ],
    references: [
      { id: "rsol_stub_ready", reference_source: "reference", title: "Reference", created_at: Date.now() },
    ],
    tree: scriptedUncertaintyModel("P(sick | +)"),
    labelled: [
      { learner_id: "sim_1", source: "simulated" },
      { learner_id: "sim_2", source: "simulated" },
      { learner_id: "sim_3", source: "simulated" },
    ],
    published: true,
  });
}

function stubProblemSummary(row: StubCatalogProblem) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    statement: row.statement,
    tags: row.tags,
    starting_canvas: row.starting_canvas,
    visibility: row.visibility,
    version: row.published_version,
    published_version: row.published_version,
    draft: row.draft
      ? {
          exists: row.draft.exists,
          updated_at: row.draft.updated_at,
          base_version: row.draft.base_version,
          content_hash: row.draft.content_hash,
          differs_from_published: row.draft.differs_from_published,
        }
      : { exists: false, differs_from_published: false, updated_at: null, base_version: row.published_version, content_hash: null },
    reference_count: row.references.length,
    has_professor_reference: row.references.some((item) => item.reference_source === "reference"),
    reference_embeddings: row.references,
    references: row.references,
  };
}

function slugifyStub(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function uncertaintyEnvelope(problem: string, cached = false) {
  const model = scriptedUncertaintyModel(problem);
  const id = `um_${createHash("sha256").update(problem).digest("hex").slice(0, 16)}`;
  storedUncertaintyModels.set(id, model);
  return {
    id,
    input_hash: createHash("sha256").update(problem).digest("hex"),
    depth: 4,
    cached,
    spend_usd: cached ? 0 : 0.01,
    created_at: Date.now(),
    model,
  };
}

globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  const skillsUrl = `${origin}/v1/skills`;
  if (url === skillsUrl || url.startsWith(`${skillsUrl}?`)) {
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method !== "POST") {
      return Response.json({ error: { message: "Only POST is supported.", code: "method_not_allowed" } }, { status: 405 });
    }
    const skillsBody =
      typeof init?.body === "string"
        ? init.body
        : input instanceof Request
          ? await input.clone().text()
          : "";
    const parsed = JSON.parse(skillsBody || "{}") as { probabilities?: unknown[]; traces?: unknown[] };
    const SKILLS_INPUT_LENGTHS = { solo: 5, bloom: 6, dok: 4, dreyfus: 5 };
    function isMapShapedSkillsInput(item: unknown): boolean {
      const record =
        item && typeof item === "object" && !Array.isArray(item)
          ? ((item as { skills_input?: unknown }).skills_input &&
            typeof (item as { skills_input?: unknown }).skills_input === "object" &&
            !Array.isArray((item as { skills_input?: unknown }).skills_input)
              ? ((item as { skills_input: Record<string, unknown> }).skills_input)
              : (item as Record<string, unknown>))
          : null;
      if (!record) return false;
      return ["solo", "bloom", "dok", "dreyfus"].some((id) => {
        const family = record[id];
        return Boolean(family) && typeof family === "object" && !Array.isArray(family);
      });
    }
    function isArrayShapedSkillsInput(item: unknown): boolean {
      const record =
        item && typeof item === "object" && !Array.isArray(item)
          ? ((item as { skills_input?: unknown }).skills_input &&
            typeof (item as { skills_input?: unknown }).skills_input === "object" &&
            !Array.isArray((item as { skills_input?: unknown }).skills_input)
              ? ((item as { skills_input: Record<string, unknown> }).skills_input)
              : (item as Record<string, unknown>))
          : null;
      if (!record) return false;
      return (Object.keys(SKILLS_INPUT_LENGTHS) as Array<keyof typeof SKILLS_INPUT_LENGTHS>).every((id) => {
        const family = record[id];
        return (
          Array.isArray(family) &&
          family.length === SKILLS_INPUT_LENGTHS[id] &&
          family.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0)
        );
      });
    }
    if (Array.isArray(parsed.probabilities)) {
      if (parsed.probabilities.some(isMapShapedSkillsInput) || !parsed.probabilities.every(isArrayShapedSkillsInput)) {
        return Response.json(
          { error: { message: "probabilities must be array-shaped skills_input in canonical taxonomy order.", code: "invalid_request" } },
          { status: 400 },
        );
      }
    }
    const count = Array.isArray(parsed.probabilities)
      ? parsed.probabilities.length
      : Array.isArray(parsed.traces)
        ? parsed.traces.length
        : 0;
    if (count < 3) {
      return Response.json({
        status: "insufficient_sessions",
        min_sessions: 3,
        session_count: count,
        taxonomies: null,
        model: "flowcfg-v4-skills",
        model_version: "4.0.0",
      });
    }
    return Response.json({
      status: "ready",
      session_count: count,
      model: "flowcfg-v4-skills",
      model_version: "4.0.0",
      taxonomies: {
        solo: {
          label: "relational",
          raw_label: "relational",
          confidence: 0.72,
          inconclusive: false,
          probabilities: {
            prestructural: 0.05,
            unistructural: 0.08,
            multistructural: 0.15,
            relational: 0.62,
            extended_abstract: 0.1,
          },
        },
        bloom: {
          label: "evaluate",
          raw_label: "evaluate",
          confidence: 0.66,
          inconclusive: false,
          probabilities: { remember: 0.05, understand: 0.1, apply: 0.18, analyse: 0.22, evaluate: 0.35, create: 0.1 },
        },
        dok: {
          label: "strategic_thinking",
          raw_label: "strategic_thinking",
          confidence: 0.61,
          inconclusive: false,
          probabilities: {
            recall: 0.1,
            skills_and_concepts: 0.25,
            strategic_thinking: 0.5,
            extended_thinking: 0.15,
          },
        },
        dreyfus: {
          label: "competent",
          raw_label: "competent",
          confidence: 0.58,
          inconclusive: false,
          probabilities: {
            novice: 0.08,
            advanced_beginner: 0.18,
            competent: 0.48,
            proficient: 0.2,
            expert: 0.06,
          },
        },
      },
    });
  }
  const embedUrl = `${origin}/v1/embed`;
  const uncertaintyUrl = `${origin}/v1/uncertainty-models`;
  const uncertaintyGet = url.match(new RegExp(`^${uncertaintyUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/([^/?]+)`));
  if (url === uncertaintyUrl || url.startsWith(`${uncertaintyUrl}?`)) {
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method !== "POST") {
      return Response.json({ error: { message: "Only POST is supported.", code: "method_not_allowed" } }, { status: 405 });
    }
    const rawBody =
      typeof init?.body === "string"
        ? init.body
        : input instanceof Request
          ? await input.clone().text()
          : "";
    const parsed = JSON.parse(rawBody || "{}") as { problem?: string };
    const problem = String(parsed.problem || "").trim();
    if (!problem) {
      return Response.json({ error: { message: "problem is required", code: "invalid_request" } }, { status: 400 });
    }
    return Response.json(uncertaintyEnvelope(problem, storedUncertaintyModels.size > 0 && false));
  }
  if (uncertaintyGet) {
    const id = decodeURIComponent(uncertaintyGet[1] || "");
    const model = storedUncertaintyModels.get(id);
    if (!model) {
      return Response.json({ error: { message: "Not found.", code: "not_found" } }, { status: 404 });
    }
    return Response.json({
      id,
      input_hash: createHash("sha256").update(model.chapterTitle).digest("hex"),
      depth: 4,
      cached: true,
      spend_usd: 0,
      created_at: Date.now(),
      model,
    });
  }
  const tagsUrl = `${origin}/v1/tags`;
  if (url === tagsUrl || url.startsWith(`${tagsUrl}?`)) {
    seedStubCatalog();
    const counts = new Map<string, number>();
    for (const row of stubCatalogProblems.values()) {
      for (const tag of row.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    return Response.json({
      tags: [...counts.entries()].map(([tag, count]) => ({ tag, count })),
    });
  }
  const problemsBase = `${origin}/v1/problems`;
  const catalogBase = `${origin}/v1/catalog/problems`;
  const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
  const rawBody =
    typeof init?.body === "string"
      ? init.body
      : input instanceof Request
        ? await input.clone().text()
        : "";
  if (
    url === catalogBase ||
    url.startsWith(`${catalogBase}/`) ||
    url.startsWith(`${catalogBase}?`) ||
    url === problemsBase ||
    url.startsWith(`${problemsBase}/`) ||
    url.startsWith(`${problemsBase}?`)
  ) {
    seedStubCatalog();
    if (url === catalogBase && method === "GET") {
      const problems = [...stubCatalogProblems.values()]
        .filter((row) => row.published)
        .map((row) => ({
          ...stubProblemSummary(row),
          dataset: { counts: { simulated: row.labelled.length, total: row.labelled.length } },
        }));
      return Response.json({ problems, next_cursor: null, has_more: false });
    }
    const datasetMatch = url.match(new RegExp(`^${catalogBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/dataset`));
    if (datasetMatch && method === "GET") {
      const row = stubCatalogProblems.get(decodeURIComponent(datasetMatch[1] || ""));
      if (!row || !row.published) {
        return Response.json({ error: { message: "Catalog problem not found.", code: "not_found" } }, { status: 404 });
      }
      return Response.json({ problem_id: row.id, total: row.labelled.length, records: row.labelled });
    }
    if ((url === problemsBase || url.startsWith(`${problemsBase}?`)) && method === "GET") {
      const parsedUrl = new URL(url);
      const q = String(parsedUrl.searchParams.get("q") || "").trim().toLowerCase();
      const tags = String(parsedUrl.searchParams.get("tags") || "")
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
      const problems = [...stubCatalogProblems.values()]
        .filter((row) => row.published)
        .filter((row) => {
          if (q && !`${row.title} ${row.statement}`.toLowerCase().includes(q)) return false;
          if (tags.length && !tags.every((tag) => row.tags.includes(tag))) return false;
          return true;
        })
        .map(stubProblemSummary);
      return Response.json({ problems, next_cursor: null, has_more: false });
    }
    if (url === problemsBase && method === "POST") {
      const parsed = JSON.parse(rawBody || "{}") as {
        title?: string;
        statement?: string;
        problem?: string;
        slug?: string;
        raw?: unknown;
        tags?: unknown;
        starting_canvas?: unknown;
        visibility?: string;
        draft_only?: boolean;
      };
      const title = String(parsed.title || "").trim();
      const statement = String(parsed.statement || parsed.problem || "").trim();
      if (!title) return Response.json({ error: { message: "title is required." } }, { status: 400 });
      if (!statement) return Response.json({ error: { message: "statement is required." } }, { status: 400 });
      const slug = slugifyStub(parsed.slug || title);
      const id = `rprob_${createHash("sha256").update(slug).digest("hex").slice(0, 10)}`;
      const source = parsed.raw ? "reference" : "generated";
      const tags = Array.isArray(parsed.tags)
        ? parsed.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim().toLowerCase())
        : [];
      const publishNow = parsed.draft_only !== true;
      const row: StubCatalogProblem = {
        id,
        slug,
        title,
        statement,
        tags,
        starting_canvas: parsed.starting_canvas ?? null,
        visibility: parsed.visibility === "public" || parsed.visibility === "key" ? parsed.visibility : "org",
        published_version: publishNow ? 1 : null,
        draft: publishNow
          ? null
          : {
              exists: true,
              title,
              statement,
              tags,
              starting_canvas: parsed.starting_canvas ?? null,
              updated_at: Date.now(),
              base_version: null,
              content_hash: "draft",
              differs_from_published: true,
            },
        versions: publishNow
          ? [{ version: 1, title, is_correction: false, content_hash: "h1", published_at: Date.now() }]
          : [],
        references: [
          {
            id: `rsol_${id}`,
            reference_source: source,
            title: source === "reference" ? "Reference" : "Generated reference",
            created_at: Date.now(),
          },
        ],
        tree: null,
        labelled: [],
        published: publishNow,
      };
      stubCatalogProblems.set(id, row);
      return Response.json(stubProblemSummary(row));
    }
    const treeMatch = url.match(new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/uncertainty-tree`));
    if (treeMatch && method === "GET") {
      const row = stubCatalogProblems.get(decodeURIComponent(treeMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      if (!row.tree) row.tree = scriptedUncertaintyModel(row.statement || row.title);
      return Response.json({
        id: `utree_${row.id}`,
        problem_id: row.id,
        tree_source: "generated",
        tree: row.tree,
        created_at: Date.now(),
      });
    }
    const distanceMatch = url.endsWith("/distance") && method === "POST";
    if (distanceMatch) {
      const id = decodeURIComponent(url.slice(problemsBase.length + 1).replace(/\/distance$/, ""));
      const row = stubCatalogProblems.get(id);
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      return Response.json({
        problem_id: row.id,
        model: "flowcfg-v3-skill-d96",
        reference_embeddings: {
          distances: row.references.map((item) => ({
            reference_id: item.id,
            reference_source: item.reference_source,
            distance: 0.12,
          })),
          average: { distance: 0.12 },
        },
        uncertainty_tree: { distance: 0.4, excess: 1.2, steps: 3, signal: "tree-mismatch" },
      });
    }
    const refMatch = url.match(
      new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/(?:reference-embeddings|references)$`),
    );
    if (refMatch) {
      const row = stubCatalogProblems.get(decodeURIComponent(refMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      if (method === "POST") {
        const parsed = JSON.parse(rawBody || "{}") as { raw?: unknown; title?: string };
        if (!parsed.raw) {
          return Response.json(
            { error: { message: "raw must be one recoverable Path object (genModel, projectedPolicy, pow)." } },
            { status: 400 },
          );
        }
        row.references = [
          {
            id: `rsol_${row.id}_ref`,
            reference_source: "reference",
            title: String(parsed.title || "Reference"),
            created_at: Date.now(),
          },
        ];
      }
      return Response.json(stubProblemSummary(row));
    }
    const draftMatch = url.match(
      new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/draft$`),
    );
    if (draftMatch) {
      const row = stubCatalogProblems.get(decodeURIComponent(draftMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      if (method === "PUT") {
        const parsed = JSON.parse(rawBody || "{}") as {
          title?: string;
          statement?: string;
          tags?: unknown;
          starting_canvas?: unknown;
        };
        const title = String(parsed.title || row.title).trim();
        const statement = String(parsed.statement || row.statement).trim();
        const tags = Array.isArray(parsed.tags)
          ? parsed.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim().toLowerCase())
          : row.tags;
        row.draft = {
          exists: true,
          title,
          statement,
          tags,
          starting_canvas: parsed.starting_canvas ?? row.starting_canvas,
          updated_at: Date.now(),
          base_version: row.published_version,
          content_hash: "draft",
          differs_from_published: true,
        };
      }
      const draft = row.draft;
      return Response.json({
        ...stubProblemSummary(row),
        title: draft?.title ?? row.title,
        statement: draft?.statement ?? row.statement,
        tags: draft?.tags ?? row.tags,
        starting_canvas: draft?.starting_canvas ?? row.starting_canvas,
        draft: stubProblemSummary(row).draft,
      });
    }
    const publishMatch = url.match(
      new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/publish$`),
    );
    if (publishMatch && method === "POST") {
      const row = stubCatalogProblems.get(decodeURIComponent(publishMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      const parsed = JSON.parse(rawBody || "{}") as { correction?: boolean };
      if (row.draft?.exists) {
        row.title = row.draft.title;
        row.statement = row.draft.statement;
        row.tags = row.draft.tags;
        row.starting_canvas = row.draft.starting_canvas;
        row.draft = null;
      }
      const nextVersion = (row.published_version || 0) + (parsed.correction ? 0 : 1) || 1;
      row.published_version = parsed.correction && row.published_version ? row.published_version : nextVersion;
      row.published = true;
      if (!parsed.correction) {
        row.versions.push({
          version: row.published_version,
          title: row.title,
          is_correction: false,
          content_hash: `h${row.published_version}`,
          published_at: Date.now(),
        });
      }
      return Response.json(stubProblemSummary(row));
    }
    const versionsMatch = url.match(
      new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)/versions(?:/(\\d+))?$`),
    );
    if (versionsMatch && method === "GET") {
      const row = stubCatalogProblems.get(decodeURIComponent(versionsMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      if (versionsMatch[2]) {
        const version = Number(versionsMatch[2]);
        const found = row.versions.find((item) => item.version === version);
        if (!found) {
          return Response.json({ error: { message: "Version not found.", code: "not_found" } }, { status: 404 });
        }
        return Response.json({ ...stubProblemSummary(row), version: found.version, title: found.title });
      }
      return Response.json({ versions: row.versions });
    }
    const patchMatch = url.match(new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)$`));
    if (patchMatch && method === "PATCH") {
      const row = stubCatalogProblems.get(decodeURIComponent(patchMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      const parsed = JSON.parse(rawBody || "{}") as { visibility?: string };
      if (parsed.visibility === "public" || parsed.visibility === "org" || parsed.visibility === "key") {
        row.visibility = parsed.visibility;
      }
      return Response.json(stubProblemSummary(row));
    }
    const getMatch = url.match(new RegExp(`^${problemsBase.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/]+)$`));
    if (getMatch && method === "GET") {
      const row = stubCatalogProblems.get(decodeURIComponent(getMatch[1] || ""));
      if (!row) {
        return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
      }
      return Response.json(stubProblemSummary(row));
    }
    return Response.json({ error: { message: "Problem not found.", code: "not_found" } }, { status: 404 });
  }
  const simulateJobs = `${origin}/simulate/jobs`;
  if (url === simulateJobs && method === "POST") {
    const parsed = JSON.parse(rawBody || "{}") as { idempotency_key?: string };
    const id = `wrun_${createHash("sha256").update(String(parsed.idempotency_key || Date.now())).digest("hex").slice(0, 8)}`;
    return Response.json({ id, duplicate: false }, { status: 202 });
  }
  const simulateGet = url.match(new RegExp(`^${simulateJobs.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}/([^/?]+)`));
  if (simulateGet && method === "GET") {
    return Response.json({
      id: decodeURIComponent(simulateGet[1] || ""),
      status: "completed",
      progress: { done: 3, total: 3, samples_written: 3, spend_usd: 0, max_usd: 1, capped: false, groups: [] },
      samples: [{ run_id: "s1", identity: "sim_1" }],
      next_cursor: 1,
      has_more: false,
      result: { sample_count: 1 },
      error: null,
    });
  }
  if (url !== embedUrl && !url.startsWith(`${embedUrl}?`)) {
    return originalFetch(input as RequestInfo, init);
  }
  if (method !== "POST") {
    return Response.json({ error: { message: "Only POST is supported.", code: "method_not_allowed" } }, { status: 405 });
  }
  const parsed = JSON.parse(rawBody) as { model?: string; raw?: unknown; input?: unknown };
  if (parsed.input !== undefined) {
    return Response.json(
      { error: { message: "OpenAI envelope is not supported. Send { model, raw } to POST /v1/embed.", code: "invalid_request" } },
      { status: 400 },
    );
  }
  if (!parsed.raw || typeof parsed.raw !== "object") {
    return Response.json(
      { error: { message: "raw must be one recoverable Path object (genModel, projectedPolicy, pow).", code: "invalid_request" } },
      { status: 400 },
    );
  }
  const model = parsed.model || FLOW_EMBEDDING_MODEL_ID;
  const encoded = stubHostEmbedding(parsed.raw, model);
  const v3 = typeof model === "string" && model.startsWith("flowcfg-v3-");
  return Response.json({
    model,
    embedding: encoded.embedding,
    channel_vectors: encoded.channel_vectors,
    ...(v3
      ? {
          model_version: "4.0.0",
          taxonomies: [],
          ai_use: {
            model: "flowcfg-v3-aiuse-d96",
            content: {
              label: "none",
              raw_label: "none",
              confidence: 0.8,
              inconclusive: false,
              probabilities: { none: 0.8, recall: 0.1, operate: 0.07, outsource: 0.03 },
            },
            agency: {
              label: "inconclusive",
              raw_label: "none",
              confidence: 0.4,
              inconclusive: true,
              probabilities: { none: 0.4, pre: 0.2, mid: 0.2, post: 0.2 },
            },
            critique: {
              label: "inconclusive",
              raw_label: "none",
              confidence: 0.4,
              inconclusive: true,
              probabilities: { none: 0.4, skim: 0.2, verify: 0.2, reconstruct: 0.2 },
            },
          },
          mental_model_maturity: {
            model: "flowcfg-v3-skill-d96",
            value: 0.62,
            band: "partial",
            raw_band: "partial",
            value_band: "connected",
            confidence: 0.7,
            inconclusive: false,
            probabilities: {
              uncertain: 0.05,
              partial: 0.2,
              connected: 0.55,
              coherent: 0.2,
            },
            embedding: encoded.embedding,
          },
          skills_input: {
            solo: [0.05, 0.1, 0.2, 0.5, 0.15],
            bloom: [0.08, 0.12, 0.2, 0.25, 0.25, 0.1],
            dok: [0.1, 0.25, 0.5, 0.15],
            dreyfus: [0.1, 0.2, 0.45, 0.2, 0.05],
          },
        }
      : {}),
  });
};
