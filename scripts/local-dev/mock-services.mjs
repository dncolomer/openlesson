#!/usr/bin/env node
/**
 * Local mock servers for zero-config development & CI E2E:
 *   :4101 — Mock remote embeddings + simulation host (POST /v1/embed, POST /v1/uncertainty-models, POST /simulate/jobs, GET /simulate/jobs/:id)
 *   :4102 — Mock OpenRouter server (POST /chat/completions)
 *   :4103 — Mock OpenAI-compatible chat server (POST /v1/chat/completions)
 *   :54321 — Optional PG16-backed Supabase Auth + PostgREST shim (omitted when --mocks-only)
 */
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");

const MOCKS_ONLY = process.argv.includes("--mocks-only");
const EMBED_PORT = Number(process.env.LOCAL_MOCK_EMBED_PORT || 4101);
const OPENROUTER_PORT = Number(process.env.LOCAL_MOCK_OPENROUTER_PORT || 4102);
const AI_PORT = Number(process.env.LOCAL_MOCK_AI_PORT || 4103);
const SUPA_PORT = Number(process.env.LOCAL_MOCK_SUPABASE_PORT || 54321);
const EXPECTED_EMBED_KEY = process.env.FLOWCFG_EMBEDDINGS_API_KEY || "local-mock-embed-key";
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service-role-key";
const BLOB_DIR = process.env.BLOB_STORE_DIR || path.join(os.tmpdir(), "openlesson-local-blobs");
fs.mkdirSync(BLOB_DIR, { recursive: true });

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = data === undefined ? "" : JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    ...extraHeaders,
  });
  res.end(body);
}

// ---- 1. Mock Remote Embeddings Server ----
const embedCalls = [];
function deterministicUnitVector(seed, dim = 96) {
  const hash = crypto.createHash("sha256").update(String(seed)).digest();
  const raw = [];
  for (let i = 0; i < dim; i += 1) {
    const b = hash[i % hash.length];
    raw.push(((b / 255) * 2 - 1) * Math.sin(i + 1));
  }
  const norm = Math.sqrt(raw.reduce((s, x) => s + x * x, 0)) || 1;
  return raw.map((x) => Number((x / norm).toFixed(6)));
}

const embedServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${EMBED_PORT}`);
  if (url.pathname === "/_calls" && req.method === "GET") {
    return sendJson(res, 200, { count: embedCalls.length, calls: embedCalls });
  }
  if (url.pathname === "/v1/uncertainty-models" && req.method === "POST") {
    const auth = String(req.headers.authorization || "");
    if (EXPECTED_EMBED_KEY && auth !== `Bearer ${EXPECTED_EMBED_KEY}`) {
      return sendJson(res, 401, { error: { message: "unauthorized" } });
    }
    const body = JSON.parse((await readBody(req)) || "{}");
    const problem = String(body.problem || "").trim();
    if (!problem) return sendJson(res, 400, { error: { message: "problem is required" } });
    const model = simulateModel(problem);
    const id = `um_mock${crypto.createHash("sha256").update(problem).digest("hex").slice(0, 12)}`;
    return sendJson(res, 200, {
      id,
      input_hash: crypto.createHash("sha256").update(problem).digest("hex"),
      depth: Number(body.depth) || 4,
      cached: false,
      spend_usd: 0,
      created_at: Date.now(),
      model,
    });
  }
  const uncertaintyGet = /^\/v1\/uncertainty-models\/([^/]+)$/.exec(url.pathname);
  if (uncertaintyGet && req.method === "GET") {
    const auth = String(req.headers.authorization || "");
    if (EXPECTED_EMBED_KEY && auth !== `Bearer ${EXPECTED_EMBED_KEY}`) {
      return sendJson(res, 401, { error: { message: "unauthorized" } });
    }
    return sendJson(res, 200, {
      id: decodeURIComponent(uncertaintyGet[1]),
      input_hash: "mock",
      depth: 4,
      cached: true,
      spend_usd: 0,
      created_at: Date.now(),
      model: simulateModel("cached"),
    });
  }
  if (url.pathname === "/v1/embed" && req.method === "POST") {
    const auth = String(req.headers.authorization || "");
    if (EXPECTED_EMBED_KEY && auth !== `Bearer ${EXPECTED_EMBED_KEY}`) {
      return sendJson(res, 401, { error: "unauthorized" });
    }
    const body = JSON.parse((await readBody(req)) || "{}");
    embedCalls.push({ at: new Date().toISOString(), keys: Object.keys(body), flowKind: body.flowKind });
    const seed = JSON.stringify(body).slice(0, 512);
    return sendJson(res, 200, {
      embedding: deterministicUnitVector(seed, 96),
      dim: 96,
      model: body.model || "flowcfg-v2.1-learned-d96",
      channel_vectors: {
        path: deterministicUnitVector(`path:${seed}`, 96),
        behavior: deterministicUnitVector(`behavior:${seed}`, 96),
      },
    });
  }
  if (url.pathname.startsWith("/simulate/jobs")) {
    const auth = String(req.headers.authorization || "");
    if (EXPECTED_EMBED_KEY && auth !== `Bearer ${EXPECTED_EMBED_KEY}`) {
      return sendJson(res, 401, { error: { message: "unauthorized" } });
    }
    if (url.pathname === "/simulate/jobs" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      if ("apiKey" in body || "api_key" in body) {
        return sendJson(res, 400, { error: { message: "Model keys are not accepted" } });
      }
      const key = String(body.idempotency_key || "");
      if (key && simJobsByKey.has(key)) return sendJson(res, 200, { id: simJobsByKey.get(key), duplicate: true });
      const id = `wrun_mock${String(simJobs.size + 1).padStart(6, "0")}`;
      simJobs.set(id, { body, computed: null });
      if (key) simJobsByKey.set(key, id);
      return sendJson(res, 202, { id, status: "queued", duplicate: false });
    }
    const match = /^\/simulate\/jobs\/([^/]+)$/.exec(url.pathname);
    const job = match ? simJobs.get(decodeURIComponent(match[1])) : null;
    if (!job || req.method !== "GET") return sendJson(res, 404, { error: { message: "Job not found." } });
    // Runs on first poll so the OpenRouter mock mode at that moment applies.
    if (!job.computed) job.computed = runMockSimJob(job.body);
    const cursor = Math.max(0, Number(url.searchParams.get("cursor")) || 0);
    const limit = Math.max(0, Number(url.searchParams.get("limit") ?? 50));
    const samples = job.computed.samples.slice(cursor, cursor + limit);
    const next = cursor + samples.length;
    return sendJson(res, 200, {
      id: match[1],
      status: "completed",
      progress: job.computed.progress,
      samples,
      next_cursor: next,
      has_more: next < job.computed.samples.length,
      result: { sample_count: job.computed.samples.length, centroids: [] },
      error: null,
    });
  }
  const auth = String(req.headers.authorization || "");
  if (
    url.pathname === "/v1/tags" ||
    url.pathname.startsWith("/v1/tags?") ||
    url.pathname.startsWith("/v1/problems") ||
    url.pathname.startsWith("/v1/catalog/problems")
  ) {
    if (EXPECTED_EMBED_KEY && auth !== `Bearer ${EXPECTED_EMBED_KEY}`) {
      return sendJson(res, 401, { error: { message: "unauthorized" } });
    }
    if (await handleMockCatalog(req, res, url)) return;
  }
  sendJson(res, 404, { error: "not_found" });
});

const mockCatalogProblems = new Map();
function seedMockCatalogProblem() {
  if (mockCatalogProblems.size) return;
  const id = "rprob_mock_ready";
  mockCatalogProblems.set(id, {
    id,
    slug: "medical-test-bayes",
    title: "PI-201 · P(sick | +)",
    statement:
      "1% of people have the disease. The test finds it 90% of the time when someone is sick, and gives a false positive 5% of the time when someone is healthy. If a person tests positive, what is P(sick | +)?",
    domain: "probability",
    difficulty: "medium",
    created_at: Date.now(),
    references: [
      {
        id: "rsol_mock_ready",
        reference_source: "professor",
        title: "Professor reference",
        created_at: Date.now(),
      },
    ],
    tree: simulateModel("P(sick | +)"),
    labelled: [
      { learner_id: "sim-ada", source: "simulated", labels: { origin: "simulated" } },
      { learner_id: "sim-bev", source: "simulated", labels: { origin: "simulated" } },
      { learner_id: "sim-cam", source: "simulated", labels: { origin: "simulated" } },
    ],
    published: true,
    tags: ["bayes"],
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
  });
}

function mockProblemSummary(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    statement: row.statement,
    domain: row.domain || "",
    difficulty: row.difficulty || "",
    created_at: row.created_at,
    tags: row.tags || [],
    version: row.published_version ?? null,
    published_version: row.published_version ?? null,
    draft: row.draft ?? null,
    reference_count: row.references.length,
    has_professor_reference: row.references.some((item) => item.reference_source === "professor"),
    reference_embeddings: row.references,
    references: row.references,
  };
}

function slugifyMock(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

async function handleMockCatalog(req, res, url) {
  seedMockCatalogProblem();
  if (url.pathname === "/v1/tags" && req.method === "GET") {
    const counts = new Map();
    for (const row of mockCatalogProblems.values()) {
      for (const tag of row.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    sendJson(res, 200, {
      tags: [...counts.entries()].map(([tag, count]) => ({ tag, count })),
    });
    return true;
  }
  const catalogList = /^\/v1\/catalog\/problems\/?$/.exec(url.pathname);
  if (catalogList && req.method === "GET") {
    const problems = [...mockCatalogProblems.values()]
      .filter((row) => row.published)
      .map((row) => ({
        ...mockProblemSummary(row),
        dataset: { counts: { simulated: row.labelled.length, total: row.labelled.length } },
      }));
    sendJson(res, 200, { problems, next_cursor: null, has_more: false });
    return true;
  }
  const catalogDataset = /^\/v1\/catalog\/problems\/([^/]+)\/dataset$/.exec(url.pathname);
  if (catalogDataset && req.method === "GET") {
    const row = mockCatalogProblems.get(decodeURIComponent(catalogDataset[1]));
    if (!row || !row.published) {
      sendJson(res, 404, { error: { message: "Catalog problem not found." } });
      return true;
    }
    sendJson(res, 200, {
      problem_id: row.id,
      total: row.labelled.length,
      records: row.labelled,
    });
    return true;
  }
  if (url.pathname === "/v1/problems" && req.method === "GET") {
    sendJson(res, 200, { problems: [...mockCatalogProblems.values()].map(mockProblemSummary) });
    return true;
  }
  if (url.pathname === "/v1/problems" && req.method === "POST") {
    const body = JSON.parse((await readBody(req)) || "{}");
    const title = String(body.title || "").trim();
    const statement = String(body.statement || body.problem || "").trim();
    const slug = slugifyMock(body.slug || title);
    if (!title) {
      sendJson(res, 400, { error: { message: "title is required." } });
      return true;
    }
    if (!statement) {
      sendJson(res, 400, { error: { message: "statement is required." } });
      return true;
    }
    const professorRaw = body.raw ?? body.reference_embedding?.raw ?? body.reference?.raw;
    const id = `rprob_mock${crypto.createHash("sha256").update(slug).digest("hex").slice(0, 10)}`;
    const source = professorRaw ? "professor" : "generated";
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim().toLowerCase()).filter(Boolean)
      : [];
    const publishNow = body.draft_only !== true;
    const row = {
      id,
      slug,
      title,
      statement,
      domain: "",
      difficulty: "",
      created_at: Date.now(),
      tags,
      published_version: publishNow ? 1 : null,
      draft: publishNow
        ? null
        : {
            exists: true,
            title,
            statement,
            tags,
            starting_canvas: body.starting_canvas ?? null,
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
          title: source === "professor" ? "Professor reference" : "Generated reference",
          created_at: Date.now(),
        },
      ],
      tree: null,
      labelled: [],
      published: publishNow,
    };
    mockCatalogProblems.set(id, row);
    sendJson(res, 200, mockProblemSummary(row));
    return true;
  }
  const problemDraft = /^\/v1\/problems\/([^/]+)\/draft$/.exec(url.pathname);
  if (problemDraft) {
    const row = mockCatalogProblems.get(decodeURIComponent(problemDraft[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found.", code: "not_found" } });
      return true;
    }
    if (req.method === "PUT") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const title = String(body.title || row.title).trim();
      const statement = String(body.statement || row.statement).trim();
      const tags = Array.isArray(body.tags)
        ? body.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim().toLowerCase())
        : row.tags || [];
      row.draft = {
        exists: true,
        title,
        statement,
        tags,
        starting_canvas: body.starting_canvas ?? row.starting_canvas ?? null,
        updated_at: Date.now(),
        base_version: row.published_version,
        content_hash: "draft",
        differs_from_published: true,
      };
    }
    const draft = row.draft;
    sendJson(res, 200, {
      ...mockProblemSummary(row),
      title: draft?.title ?? row.title,
      statement: draft?.statement ?? row.statement,
      tags: draft?.tags ?? row.tags,
    });
    return true;
  }
  const problemPublish = /^\/v1\/problems\/([^/]+)\/publish$/.exec(url.pathname);
  if (problemPublish && req.method === "POST") {
    const row = mockCatalogProblems.get(decodeURIComponent(problemPublish[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found.", code: "not_found" } });
      return true;
    }
    const body = JSON.parse((await readBody(req)) || "{}");
    if (row.draft?.exists) {
      row.title = row.draft.title;
      row.statement = row.draft.statement;
      row.tags = row.draft.tags;
      row.draft = null;
    }
    const correction = body.correction === true;
    const nextVersion = (row.published_version || 0) + (correction ? 0 : 1) || 1;
    row.published_version = correction && row.published_version ? row.published_version : nextVersion;
    row.published = true;
    if (!correction) {
      row.versions = row.versions || [];
      row.versions.push({
        version: row.published_version,
        title: row.title,
        is_correction: false,
        content_hash: `h${row.published_version}`,
        published_at: Date.now(),
      });
    }
    sendJson(res, 200, mockProblemSummary(row));
    return true;
  }
  const problemVersions = /^\/v1\/problems\/([^/]+)\/versions(?:\/(\d+))?$/.exec(url.pathname);
  if (problemVersions && req.method === "GET") {
    const row = mockCatalogProblems.get(decodeURIComponent(problemVersions[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found.", code: "not_found" } });
      return true;
    }
    if (problemVersions[2]) {
      const version = Number(problemVersions[2]);
      const found = (row.versions || []).find((item) => item.version === version);
      if (!found) {
        sendJson(res, 404, { error: { message: "Version not found.", code: "not_found" } });
        return true;
      }
      sendJson(res, 200, { ...mockProblemSummary(row), version: found.version, title: found.title });
      return true;
    }
    sendJson(res, 200, { versions: row.versions || [] });
    return true;
  }
  const problemTree = /^\/v1\/problems\/([^/]+)\/uncertainty-tree$/.exec(url.pathname);
  if (problemTree && req.method === "GET") {
    const row = mockCatalogProblems.get(decodeURIComponent(problemTree[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found." } });
      return true;
    }
    if (!row.tree) row.tree = simulateModel(row.statement || row.title);
    sendJson(res, 200, {
      id: `utree_${row.id}`,
      problem_id: row.id,
      tree_source: "generated",
      tree: row.tree,
      created_at: Date.now(),
    });
    return true;
  }
  const problemDistance = /^\/v1\/problems\/([^/]+)\/distance$/.exec(url.pathname);
  if (problemDistance && req.method === "POST") {
    const row = mockCatalogProblems.get(decodeURIComponent(problemDistance[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found." } });
      return true;
    }
    sendJson(res, 200, {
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
    return true;
  }
  const problemRefs = /^\/v1\/problems\/([^/]+)\/(?:reference-embeddings|references)$/.exec(url.pathname);
  if (problemRefs) {
    const row = mockCatalogProblems.get(decodeURIComponent(problemRefs[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found." } });
      return true;
    }
    if (req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      if (!body.raw && !body.genModel) {
        sendJson(res, 400, { error: { message: "raw must be one recoverable Path object (genModel, projectedPolicy, pow)." } });
        return true;
      }
      row.references = [
        {
          id: `rsol_${row.id}_prof`,
          reference_source: "professor",
          title: String(body.title || "Professor reference"),
          created_at: Date.now(),
        },
      ];
    }
    if (req.method === "GET" || req.method === "POST") {
      sendJson(res, 200, mockProblemSummary(row));
      return true;
    }
  }
  const problemGet = /^\/v1\/problems\/([^/]+)$/.exec(url.pathname);
  if (problemGet && req.method === "GET") {
    const row = mockCatalogProblems.get(decodeURIComponent(problemGet[1]));
    if (!row) {
      sendJson(res, 404, { error: { message: "Problem not found." } });
      return true;
    }
    sendJson(res, 200, mockProblemSummary(row));
    return true;
  }
  return false;
}

function simulateModel(problem) {
  const ids = ["root", "a", "b", "c"];
  return {
    chapterTitle: String(problem || "problem"),
    rootId: "root",
    focusId: "root",
    step: 0,
    boardNotes: [],
    branches: ids.map((id) => ({
      id,
      parentId: id === "root" ? null : "root",
      title: id,
      question: `${problem} (${id})`,
      territory: id,
      observation: id,
      depth: id === "root" ? 0 : 1,
      status: "open",
      edges: [],
    })),
  };
}

// Stand-in for the simulation host. AI-use spend follows the shared OpenRouter mock mode below.
const simJobs = new Map();
const simJobsByKey = new Map();
const MOCK_SIM_JOB_MAX_USD = Number(process.env.LOCAL_MOCK_SIM_JOB_MAX_USD || 0.1);

function runMockSimJob(body) {
  const flows = Array.isArray(body.flows) ? body.flows : [];
  const strategies = Array.isArray(body.strategies) ? body.strategies : [];
  const perStrategy = Math.max(1, Number(body.samples_per_strategy) || 3);
  const samples = [];
  const groups = [];
  for (const strategy of strategies) {
    const strategyId = typeof strategy === "string" ? strategy : strategy.id;
    const group = { group_id: strategyId, family: "exploration", name: strategy.name || strategyId, done: 0, failed: 0, total: perStrategy, cost_usd: 0 };
    groups.push(group);
    for (let index = 0; index < perStrategy; index += 1) {
      const flow = flows[index % Math.max(1, flows.length)] || { id: "flow", problems: ["Problem"] };
      const problem = (flow.problems || [])[index % Math.max(1, (flow.problems || []).length)] || "Problem";
      const seed = `${strategyId}:${flow.id}:${index}`;
      const model = flow.reference_model || simulateModel(problem);
      const ids = model.branches.map((b) => b.id);
      const hash = crypto.createHash("sha256").update(seed).digest();
      const sequence = [...hash.subarray(0, 6)].map((b) => ids[b % ids.length]);
      const pow = sequence.map((branchId, step) => ({
        type: "tool_call",
        tool_name: "simulated",
        tool_action: "step",
        timestamp_ms: 1000 + step * 500,
        payload: branchId,
        metadata: { simulated: true, strategyId, seed, instructions: strategy.instructions || strategyId },
      }));
      samples.push({
        run_id: `sim_${strategyId}_${index}_${seed.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24)}`,
        family: "exploration",
        group_id: strategyId,
        group_name: group.name,
        flow_id: flow.id,
        identity: `Simulated · ${group.name}`,
        link_label: null,
        model,
        sequence,
        pow,
        cost_usd: 0,
        embedding: { embedding_model_id: "flowcfg-v2.1-learned-d96", vector: deterministicUnitVector(`walk:${seed}`, 96) },
      });
      group.done += 1;
    }
  }
  let spend = 0;
  let capped = false;
  const aiUse = body.ai_use || {};
  const flow = flows[0] || { id: "flow", problems: ["Problem"] };
  for (const catalogId of Array.isArray(aiUse.catalog_ids) ? aiUse.catalog_ids : []) {
    const total = Math.max(1, Number(aiUse.samples_per_ai_use) || 3);
    const group = { group_id: catalogId, family: "ai_use", name: catalogId, done: 0, failed: 0, total, cost_usd: 0 };
    groups.push(group);
    for (let index = 0; index < total && !capped; index += 1) {
      openRouterCalls.push({ at: new Date().toISOString(), model: catalogId, authPresent: true, via: "simulation-host" });
      if (openRouterMode === "rate-limit-once" && !openRouterRateLimitHit) {
        openRouterRateLimitHit = true;
        openRouterCalls.push({ at: new Date().toISOString(), model: catalogId, authPresent: true, via: "simulation-host" });
      }
      const cost = openRouterMode === "expensive" ? 0.25 : 0.005;
      if (spend + cost > MOCK_SIM_JOB_MAX_USD) {
        capped = true;
        break;
      }
      spend += cost;
      group.cost_usd += cost;
      const seed = `${catalogId}:${flow.id}:${index}`;
      samples.push({
        run_id: `aiusim_${catalogId}_${index}_${seed.replace(/[^a-z0-9._-]/gi, "").slice(0, 24)}`,
        family: "ai_use",
        group_id: catalogId,
        group_name: catalogId,
        flow_id: flow.id,
        identity: `AI · ${catalogId}`,
        link_label: "ai-use",
        model: flow.reference_model || simulateModel((flow.problems || [])[0] || "Problem"),
        sequence: ["root"],
        pow: [
          {
            type: "tool_call",
            tool_name: "ai_use",
            tool_action: "board_done",
            timestamp_ms: 1000,
            payload: "Completed on canvas",
            metadata: { simulated: true, catalogId, seed },
          },
        ],
        cost_usd: cost,
        embedding: { embedding_model_id: "flowcfg-v2.1-learned-d96", vector: deterministicUnitVector(`ai:${seed}`, 96) },
      });
      group.done += 1;
    }
  }
  const done = groups.reduce((sum, row) => sum + row.done, 0);
  const total = groups.reduce((sum, row) => sum + row.total, 0);
  return {
    samples,
    progress: { groups, done, total, samples_written: samples.length, spend_usd: spend, max_usd: MOCK_SIM_JOB_MAX_USD, capped },
  };
}

// ---- 2. Mock OpenRouter Server ----
let openRouterMode = "normal";
let openRouterRateLimitHit = false;
const openRouterCalls = [];

const openRouterServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${OPENROUTER_PORT}`);
  if (url.pathname === "/_mode" && req.method === "POST") {
    const body = JSON.parse((await readBody(req)) || "{}");
    openRouterMode = body.mode || "normal";
    openRouterRateLimitHit = false;
    return sendJson(res, 200, { mode: openRouterMode });
  }
  if (url.pathname === "/_calls" && req.method === "GET") {
    return sendJson(res, 200, { count: openRouterCalls.length, calls: openRouterCalls });
  }
  if (url.pathname === "/chat/completions" && req.method === "POST") {
    const body = JSON.parse((await readBody(req)) || "{}");
    openRouterCalls.push({
      at: new Date().toISOString(),
      model: body.model,
      usage: body.usage,
      hasReasoning: "reasoning" in body,
      authPresent: Boolean(req.headers.authorization),
    });
    if (openRouterMode === "rate-limit-once" && !openRouterRateLimitHit) {
      openRouterRateLimitHit = true;
      return sendJson(
        res,
        429,
        { error: { message: "Rate limited by local mock OpenRouter" } },
        { "Retry-After": "1" },
      );
    }
    const cost = openRouterMode === "expensive" ? 0.25 : 0.005;
    return sendJson(res, 200, {
      id: `gen_mock_${openRouterCalls.length}`,
      usage: { prompt_tokens: 400, completion_tokens: 120, cost },
      choices: [
        {
          finish_reason: "tool_calls",
          message: {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: `call_mock_${openRouterCalls.length}`,
                type: "function",
                function: {
                  name: "board_done",
                  arguments: JSON.stringify({ summary: "Completed on canvas" }),
                },
              },
            ],
          },
        },
      ],
    });
  }
  sendJson(res, 404, { error: "not_found" });
});

// ---- 3. Mock OpenAI-compatible Chat Server ----
const aiCalls = [];
const aiChatServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${AI_PORT}`);
  if (url.pathname === "/_calls" && req.method === "GET") {
    return sendJson(res, 200, { count: aiCalls.length, calls: aiCalls });
  }
  if (url.pathname === "/v1/chat/completions" && req.method === "POST") {
    const body = JSON.parse((await readBody(req)) || "{}");
    const promptText = JSON.stringify(body.messages || "");
    const schemaName = body.response_format?.json_schema?.name || "";
    aiCalls.push({ at: new Date().toISOString(), model: body.model, schemaName });

    let content = JSON.stringify({ ok: true });
    if (schemaName === "session_branch_regions") {
      content = JSON.stringify({
        premise: "Gradient descent minimizes smooth objectives by stepping opposite the local gradient.",
        question: "How does the learning rate govern convergence versus divergence in gradient descent?",
        territory: "First-order optimization dynamics for smooth objectives.",
        observation: "Connect the Taylor upper bound to the step-size threshold.",
        regions: [
          {
            title: "Update Rule Derivation",
            question: "Why does moving opposite the gradient give steepest local descent?",
            territory: "Directional derivatives and first-order Taylor approximation.",
            observation: "Writes theta_{t+1} = theta_t - alpha grad L(theta_t).",
            edgePrice: 12,
          },
          {
            title: "Step Size Stability",
            question: "What happens when alpha exceeds 2/L on an L-smooth quadratic?",
            territory: "Eigenvalue contraction and oscillation thresholds.",
            observation: "Identifies oscillation and divergence past 2/L.",
            edgePrice: 18,
          },
          {
            title: "Conditioning and Curvature",
            question: "How does ill-conditioning slow down steepest descent along narrow valleys?",
            territory: "Hessian condition number and zig-zag trajectories.",
            observation: "Contrasts maximum and minimum curvature eigenvalues.",
            edgePrice: 24,
          },
        ],
      });
    } else if (schemaName === "session_branch_avenues") {
      content = JSON.stringify({
        avenues: [
          {
            region: 0,
            title: "Taylor Expansion Bound",
            question: "How does the L-smoothness quadratic upper bound justify the update?",
            territory: "Quadratic majorization at the current iterate.",
            observation: "Minimizing the upper bound yields step size 1/L.",
            edgePrice: 15,
          },
          {
            region: 1,
            title: "1D Quadratic Example",
            question: "What sequence emerges for f(x) = (L/2)x^2 when alpha = 2/L?",
            territory: "Exact geometric recurrence x_{t+1} = (1 - alpha L) x_t.",
            observation: "The iterate flips sign without shrinking.",
            edgePrice: 20,
          },
          {
            region: 2,
            title: "Preconditioning Remedy",
            question: "How does rescaling coordinates reduce the condition number?",
            territory: "Diagonal scaling and curvature normalization.",
            observation: "Rescaling aligns step sizes across axes.",
            edgePrice: 28,
          },
        ],
      });
    } else if (schemaName === "session_branch_region") {
      content = JSON.stringify({
        region: {
          title: "Stochastic Extension",
          question: "Why must step sizes decay when gradients contain noise?",
          territory: "Variance floor in stochastic gradient descent.",
          observation: "Constant step size leaves a noise ball around the optimum.",
          edgePrice: 22,
        },
      });
    } else if (schemaName === "session_policy_hidden_state") {
      const idMatch = /"id"\s*:\s*"([^"]+)"/.exec(promptText);
      content = JSON.stringify({
        hiddenStateId: idMatch ? idMatch[1] : "root",
        confidence: 0.88,
        line: "You connected the update rule directly to the step-size stability condition.",
      });
    } else if (schemaName === "sounding_gap_project") {
      const idMatch = /"id"\s*:\s*"([^"]+)"/.exec(promptText);
      content = JSON.stringify({
        candidateId: idMatch ? idMatch[1] : "root",
        confidence: 0.82,
      });
    } else if (schemaName === "session_policy_suggestion") {
      content = JSON.stringify({
        text: "Test your step-size condition on a simple one-dimensional quadratic.",
      });
    }

    return sendJson(res, 200, {
      id: `chatcmpl_mock_${aiCalls.length}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: body.model || "mock-chat-model",
      choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
    });
  }
  sendJson(res, 404, { error: "not_found" });
});

embedServer.listen(EMBED_PORT, "127.0.0.1", () => console.log(`READY mock-embeddings :${EMBED_PORT}`));
openRouterServer.listen(OPENROUTER_PORT, "127.0.0.1", () => console.log(`READY mock-openrouter :${OPENROUTER_PORT}`));
aiChatServer.listen(AI_PORT, "127.0.0.1", () => console.log(`READY mock-ai-chat :${AI_PORT}`));

// ---- 4. Optional PG16-backed Supabase Shim (for e2e:local / CI without full Supabase containers) ----
if (!MOCKS_ONLY) {
  const pool = new Pool(
    process.env.LOCAL_PG_URL
      ? { connectionString: process.env.LOCAL_PG_URL }
      : {
          host: process.env.LOCAL_PG_HOST || "127.0.0.1",
          port: Number(process.env.LOCAL_PG_PORT || 5432),
          user: process.env.LOCAL_PG_USER || "e2e_user",
          password: process.env.LOCAL_PG_PASSWORD || "e2e_pass",
          database: process.env.LOCAL_PG_DB || "openlesson_clean",
        },
  );

  const JWT_SECRET = "local-e2e-jwt-secret";
  const passwordsByEmail = new Map();
  const columnTypesCache = new Map();

  const b64u = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  function signJwt(payload) {
    const header = b64u({ alg: "HS256", typ: "JWT" });
    const body = b64u({
      aud: "authenticated",
      role: "authenticated",
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400,
      ...payload,
    });
    const sig = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
    return `${header}.${body}.${sig}`;
  }
  function verifyJwt(token) {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const sig = crypto.createHmac("sha256", JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest("base64url");
    if (sig !== parts[2]) return null;
    try {
      return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch {
      return null;
    }
  }
  function quoteIdent(ident) {
    if (/^[a-z_][a-z0-9_]*$/i.test(ident)) return `"${ident}"`;
    const arrow = /^([a-z_][a-z0-9_]*)(->>?)([a-z0-9_]+)$/i.exec(ident);
    if (arrow) return `"${arrow[1]}"${arrow[2]}'${arrow[3]}'`;
    throw new Error(`Unsafe identifier: ${ident}`);
  }
  function parseSelectList(raw) {
    if (!raw || raw === "*") return "*";
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean).filter((s) => !s.includes("("));
    return parts.length ? parts.map((c) => (c === "*" ? "*" : quoteIdent(c))).join(", ") : "*";
  }
  function buildFilterExpr(col, expr, params) {
    const colSql = quoteIdent(col);
    if (expr.startsWith("eq.")) { params.push(expr.slice(3)); return `${colSql} = $${params.length}`; }
    if (expr.startsWith("neq.")) { params.push(expr.slice(4)); return `${colSql} <> $${params.length}`; }
    if (expr.startsWith("gt.")) { params.push(expr.slice(3)); return `${colSql} > $${params.length}`; }
    if (expr.startsWith("gte.")) { params.push(expr.slice(4)); return `${colSql} >= $${params.length}`; }
    if (expr.startsWith("lt.")) { params.push(expr.slice(3)); return `${colSql} < $${params.length}`; }
    if (expr.startsWith("lte.")) { params.push(expr.slice(4)); return `${colSql} <= $${params.length}`; }
    if (expr.startsWith("is.")) {
      const val = expr.slice(3).toLowerCase();
      if (val === "null") return `${colSql} IS NULL`;
      if (val === "true") return `${colSql} IS TRUE`;
      if (val === "false") return `${colSql} IS FALSE`;
      if (val === "not.null") return `${colSql} IS NOT NULL`;
    }
    if (expr.startsWith("not.is.null")) return `${colSql} IS NOT NULL`;
    if (expr.startsWith("in.(") && expr.endsWith(")")) {
      const vals = expr.slice(4, -1).split(",").map((s) => s.trim().replace(/^"(.*)"$/, "$1")).filter(Boolean);
      if (!vals.length) return "FALSE";
      return `${colSql} IN (${vals.map((v) => { params.push(v); return `$${params.length}`; }).join(", ")})`;
    }
    if (expr.startsWith("cs.")) { params.push(expr.slice(3)); return `${colSql} @> $${params.length}::jsonb`; }
    if (expr.startsWith("ilike.")) { params.push(expr.slice(6).replace(/\*/g, "%")); return `${colSql} ILIKE $${params.length}`; }
    if (expr.startsWith("like.")) { params.push(expr.slice(5).replace(/\*/g, "%")); return `${colSql} LIKE $${params.length}`; }
    throw new Error(`Unsupported PostgREST filter: ${col}=${expr}`);
  }
  function buildWhere(searchParams, params) {
    const clauses = [];
    const reserved = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
    for (const [key, val] of searchParams.entries()) {
      if (reserved.has(key)) continue;
      if (key === "or") {
        const inner = val.startsWith("(") && val.endsWith(")") ? val.slice(1, -1) : val;
        const orClauses = inner.split(",").map((s) => s.trim()).filter(Boolean).map((p) => {
          const dot = p.indexOf(".");
          return buildFilterExpr(p.slice(0, dot), p.slice(dot + 1), params);
        });
        if (orClauses.length) clauses.push(`(${orClauses.join(" OR ")})`);
        continue;
      }
      clauses.push(buildFilterExpr(key, val, params));
    }
    return clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  }
  function buildOrder(orderParam) {
    if (!orderParam) return "";
    return (
      "ORDER BY " +
      orderParam
        .split(",")
        .map((part) => {
          const [col, dir, nulls] = part.trim().split(".");
          let s = `${quoteIdent(col)} ${dir === "desc" ? "DESC" : "ASC"}`;
          if (nulls === "nullsfirst") s += " NULLS FIRST";
          if (nulls === "nullslast") s += " NULLS LAST";
          return s;
        })
        .join(", ")
    );
  }
  async function getTableColumnTypes(table) {
    if (columnTypesCache.has(table)) return columnTypesCache.get(table);
    const { rows } = await pool.query(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
      [table],
    );
    const map = new Map(rows.map((r) => [r.column_name, r.data_type]));
    columnTypesCache.set(table, map);
    return map;
  }
  function coerceVal(val, dataType) {
    if (val === undefined || val === null) return null;
    if (dataType === "jsonb" || dataType === "json") {
      return typeof val === "string" ? val : JSON.stringify(val);
    }
    return val;
  }

  const supabaseServer = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://127.0.0.1:${SUPA_PORT}`);
      const pathname = url.pathname;
      const rawBody = await readBody(req);
      const jsonBody = rawBody ? JSON.parse(rawBody) : {};

      if (pathname === "/auth/v1/signup" && req.method === "POST") {
        const email = String(jsonBody.email || "").trim().toLowerCase();
        const password = String(jsonBody.password || "");
        const meta = jsonBody.data || {};
        if (!email || !password) return sendJson(res, 400, { msg: "email and password required" });
        const existing = await pool.query(`SELECT id FROM auth.users WHERE lower(email) = $1`, [email]);
        if (existing.rows.length) return sendJson(res, 422, { error_code: "user_already_exists", msg: "User already registered" });
        const id = crypto.randomUUID();
        await pool.query(`INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, $2, $3::jsonb)`, [id, email, JSON.stringify(meta)]);
        passwordsByEmail.set(email, { id, password, meta });
        return sendJson(res, 200, {
          access_token: signJwt({ sub: id, email }),
          token_type: "bearer",
          expires_in: 86400,
          expires_at: Math.floor(Date.now() / 1000) + 86400,
          refresh_token: `rt_${id}`,
          user: { id, aud: "authenticated", role: "authenticated", email, email_confirmed_at: new Date().toISOString(), user_metadata: meta },
        });
      }

      if (pathname === "/auth/v1/token" && req.method === "POST") {
        const email = String(jsonBody.email || "").trim().toLowerCase();
        const password = String(jsonBody.password || "");
        const rec = passwordsByEmail.get(email);
        const { rows } = await pool.query(`SELECT id, email, raw_user_meta_data FROM auth.users WHERE lower(email) = $1`, [email]);
        if (!rows.length || (rec && rec.password !== password)) {
          return sendJson(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
        }
        const row = rows[0];
        return sendJson(res, 200, {
          access_token: signJwt({ sub: row.id, email: row.email }),
          token_type: "bearer",
          expires_in: 86400,
          expires_at: Math.floor(Date.now() / 1000) + 86400,
          refresh_token: `rt_${row.id}`,
          user: { id: row.id, aud: "authenticated", role: "authenticated", email: row.email, user_metadata: row.raw_user_meta_data || {} },
        });
      }

      if (pathname === "/auth/v1/user" && req.method === "GET") {
        const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
        const claims = verifyJwt(token);
        if (!claims?.sub) return sendJson(res, 401, { message: "Invalid JWT" });
        const { rows } = await pool.query(`SELECT id, email, raw_user_meta_data FROM auth.users WHERE id = $1`, [claims.sub]);
        if (!rows.length) return sendJson(res, 401, { message: "User not found" });
        const row = rows[0];
        return sendJson(res, 200, { id: row.id, aud: "authenticated", role: "authenticated", email: row.email, user_metadata: row.raw_user_meta_data || {} });
      }

      if (pathname.startsWith("/auth/v1/admin/users") && req.method === "POST") {
        const email = String(jsonBody.email || "").trim().toLowerCase();
        const password = String(jsonBody.password || "pass123456");
        const meta = jsonBody.user_metadata || {};
        const id = crypto.randomUUID();
        await pool.query(`INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, $2, $3::jsonb)`, [id, email, JSON.stringify(meta)]);
        passwordsByEmail.set(email, { id, password, meta });
        return sendJson(res, 200, { id, email, user_metadata: meta, email_confirmed_at: new Date().toISOString() });
      }

      if (pathname.startsWith("/auth/v1/admin/users/") && req.method === "GET") {
        const id = pathname.slice("/auth/v1/admin/users/".length);
        const { rows } = await pool.query(`SELECT id, email, raw_user_meta_data FROM auth.users WHERE id = $1`, [id]);
        if (!rows.length) return sendJson(res, 404, { message: "User not found" });
        return sendJson(res, 200, { id: rows[0].id, email: rows[0].email, user_metadata: rows[0].raw_user_meta_data || {} });
      }

      if (pathname === "/auth/v1/admin/users" && req.method === "GET") {
        const { rows } = await pool.query(`SELECT id, email, raw_user_meta_data FROM auth.users`);
        return sendJson(res, 200, { users: rows.map((r) => ({ id: r.id, email: r.email, user_metadata: r.raw_user_meta_data || {} })) });
      }

      if (pathname.startsWith("/rest/v1/rpc/") && req.method === "POST") {
        const fn = pathname.slice("/rest/v1/rpc/".length);
        const entries = Object.entries(jsonBody || {});
        const params = [];
        const argsSql = entries.map(([k, v]) => { params.push(v); return `${quoteIdent(k)} => $${params.length}`; }).join(", ");
        const { rows } = await pool.query(`SELECT * FROM public.${quoteIdent(fn)}(${argsSql})`, params);
        return sendJson(res, 200, rows);
      }

      if (pathname.startsWith("/rest/v1/")) {
        const table = pathname.slice("/rest/v1/".length).split("/")[0];
        const colTypes = await getTableColumnTypes(table);
        const accept = String(req.headers.accept || "");
        const prefer = String(req.headers.prefer || "");
        const wantsObject = accept.includes("application/vnd.pgrst.object+json");
        const wantsCount = prefer.includes("count=exact");
        const isServiceRole =
          String(req.headers.apikey || "") === SERVICE_ROLE_KEY ||
          String(req.headers.authorization || "").includes(SERVICE_ROLE_KEY);

        if (req.method === "GET" || req.method === "HEAD") {
          const params = [];
          const whereSql = buildWhere(url.searchParams, params);
          const orderSql = buildOrder(url.searchParams.get("order"));
          const limit = url.searchParams.get("limit");
          const offset = url.searchParams.get("offset");
          const selectSql = parseSelectList(url.searchParams.get("select"));
          if (req.method === "HEAD") {
            const { rows } = await pool.query(`SELECT count(*)::int AS c FROM public.${quoteIdent(table)} ${whereSql}`, params);
            res.writeHead(200, { "Content-Range": `0-0/${rows[0]?.c ?? 0}`, "Content-Type": "application/json" });
            return res.end();
          }
          let sql = `SELECT ${selectSql} FROM public.${quoteIdent(table)} ${whereSql} ${orderSql}`;
          if (limit && /^\d+$/.test(limit)) sql += ` LIMIT ${limit}`;
          if (offset && /^\d+$/.test(offset)) sql += ` OFFSET ${offset}`;
          const { rows } = await pool.query(sql, params);
          const headers = {};
          if (wantsCount) {
            const cnt = await pool.query(`SELECT count(*)::int AS c FROM public.${quoteIdent(table)} ${whereSql}`, params);
            headers["Content-Range"] = `0-${Math.max(0, rows.length - 1)}/${cnt.rows[0]?.c ?? 0}`;
          }
          if (wantsObject) {
            if (rows.length !== 1) return sendJson(res, 406, { code: "PGRST116", message: `0 or multiple rows (${rows.length})` });
            return sendJson(res, 200, rows[0], headers);
          }
          return sendJson(res, 200, rows, headers);
        }

        if (req.method === "POST") {
          const items = Array.isArray(jsonBody) ? jsonBody : [jsonBody];
          const selectSql = parseSelectList(url.searchParams.get("select"));
          const isUpsert = prefer.includes("resolution=merge-duplicates");
          const onConflict = url.searchParams.get("on_conflict") || "id";
          const inserted = [];
          for (const item of items) {
            const keys = Object.keys(item).filter((k) => item[k] !== undefined);
            const params = keys.map((k) => coerceVal(item[k], colTypes.get(k)));
            let sql = `INSERT INTO public.${quoteIdent(table)} (${keys.map(quoteIdent).join(", ")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(", ")})`;
            if (isUpsert) {
              const conflictCols = onConflict.split(",").map((c) => quoteIdent(c.trim())).join(", ");
              const updates = keys
                .filter((k) => !onConflict.split(",").map((c) => c.trim()).includes(k))
                .map((k) => `${quoteIdent(k)} = EXCLUDED.${quoteIdent(k)}`)
                .join(", ");
              sql += updates ? ` ON CONFLICT (${conflictCols}) DO UPDATE SET ${updates}` : ` ON CONFLICT (${conflictCols}) DO NOTHING`;
            }
            sql += ` RETURNING ${selectSql}`;
            const { rows } = await pool.query(sql, params);
            inserted.push(...rows);
          }
          if (wantsObject) {
            if (inserted.length !== 1) return sendJson(res, 406, { code: "PGRST116", message: "0 or multiple rows" });
            return sendJson(res, 201, inserted[0]);
          }
          return sendJson(res, 201, prefer.includes("return=representation") || url.searchParams.get("select") ? inserted : []);
        }

        if (req.method === "PATCH") {
          const keys = Object.keys(jsonBody).filter((k) => jsonBody[k] !== undefined);
          const params = keys.map((k) => coerceVal(jsonBody[k], colTypes.get(k)));
          const setSql = keys.map((k, i) => `${quoteIdent(k)} = $${i + 1}`).join(", ");
          const whereSql = buildWhere(url.searchParams, params);
          const selectSql = parseSelectList(url.searchParams.get("select"));
          const client = await pool.connect();
          let rows;
          try {
            await client.query("BEGIN");
            if (isServiceRole) await client.query(`SELECT set_config('request.jwt.claim.role', 'service_role', true)`);
            const result = await client.query(`UPDATE public.${quoteIdent(table)} SET ${setSql} ${whereSql} RETURNING ${selectSql}`, params);
            await client.query("COMMIT");
            rows = result.rows;
          } catch (e) {
            await client.query("ROLLBACK").catch(() => {});
            throw e;
          } finally {
            client.release();
          }
          if (wantsObject) {
            if (rows.length !== 1) return sendJson(res, 406, { code: "PGRST116", message: "0 or multiple rows" });
            return sendJson(res, 200, rows[0]);
          }
          return sendJson(res, 200, rows);
        }

        if (req.method === "DELETE") {
          const params = [];
          const whereSql = buildWhere(url.searchParams, params);
          const selectSql = parseSelectList(url.searchParams.get("select"));
          const { rows } = await pool.query(`DELETE FROM public.${quoteIdent(table)} ${whereSql} RETURNING ${selectSql}`, params);
          return sendJson(res, 200, rows);
        }
      }
      sendJson(res, 404, { message: `Unhandled mock Supabase path: ${req.method} ${pathname}` });
    } catch (err) {
      sendJson(res, 400, { code: err.code || "PGRST000", message: err.message, details: err.detail || null });
    }
  });

  supabaseServer.listen(SUPA_PORT, "127.0.0.1", () => console.log(`READY supabase-shim :${SUPA_PORT}`));
}
