/**
 * Persistence for verification flows.
 * Supabase is used when the service role and the flows table are available.
 * Otherwise the process keeps one reducer state on globalThis so every route
 * bundle sees the same flows. The public runner and owner APIs still work
 * without a live database.
 * Identity checks, question picks, and result attribution always go through
 * `applyVerificationCommand`.
 */

import { FLOW_EMBEDDING_MODEL_ID } from "@/lib/flow-embedding";
import { randomBytes, randomUUID } from "node:crypto";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json, TableInsert, TableUpdate } from "@/lib/supabase/database.types";
import { hashPrivateToken } from "@/lib/verify-session/verify-session-brief";
import { flowCountdownMinutes } from "@/lib/flow-countdown";
import { parseLearningModelSize } from "@/lib/learning-model";
import {
  applyVerificationCommand,
  emptyVerificationState,
  flowByPublicToken,
  normalizeQuestionPool,
  startChoicesForFlow,
  type VerificationCommand,
  type VerificationCommandResult,
  type VerificationFlow,
  type VerificationFlowResult,
  type VerificationState,
} from "@/lib/protocols/verification-flow";
import { flowArchivedAtFromRow, listedAuthorFlows } from "@/lib/flow-archive";
import { parseExactProblemOnCanvas } from "@/lib/product-flow";
import { parseFlowOpeningCanvasSceneForKind } from "@/lib/work-canvas/flow-opening-canvas";
import {
  parseFlowEnforcedChannels,
  serializeFlowEnforcedChannels,
  withEnforcedChannelsMetadata,
} from "@/lib/flow-channels";
import { parseFlowArtifacts, serializeFlowArtifacts } from "@/lib/protocols/flow-artifacts";
import { parseFlowUnsysSeed, serializeFlowUnsysSeed } from "@/lib/flow-unsys-seed";
import {
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
} from "@/lib/extended-commands";
import { parseProtocolSettingId } from "@/lib/organization/protocol-settings";
import { rememberInvokeSession } from "@/lib/extended-commands/invoke";
import { writeFlowRowWithOptionalColumns } from "@/lib/protocols/flow-row-write";
import {
  flowHasPublishedProblemVersion,
  mergeProblemPinJson,
  parseProblemVersion,
  pinFromFlow,
  sessionProblemPinFields,
  UNPUBLISHED_LEARNER_LAUNCH_MESSAGE,
} from "@/lib/problems/session-pin";
import {
  normalizeStudyCode,
  parseRequireStudyCode,
  withStudyCodeMetadata,
} from "@/lib/study-code";

function inviteFlowSessionOwner(input: {
  flowOwnerUserId: string;
}): { user_id: string } {
  const ownerUserId = String(input.flowOwnerUserId || "").trim();
  return { user_id: ownerUserId };
}
import { getFlowLinkByToken, withFlowLinkMetadata } from "@/lib/protocols/flow-links";
import { isMissingOrganizationIdColumn } from "@/lib/organization/membership";

const VERIFICATION_FLOW_GLOBAL = "__openlessonVerificationFlowRepository";

type VerificationRepositoryGlobal = {
  memory: VerificationState;
  backend: "unknown" | "supabase" | "memory";
};

/**
 * Route handlers are separate server bundles. A module-level `let` would give
 * the public claim route and the results route different flow lists, so End
 * session could not find the flow it just started. One process-wide record.
 */
function verificationRepositoryGlobal(): VerificationRepositoryGlobal {
  const scope = globalThis as typeof globalThis & {
    [VERIFICATION_FLOW_GLOBAL]?: VerificationRepositoryGlobal;
  };
  if (!scope[VERIFICATION_FLOW_GLOBAL]) {
    scope[VERIFICATION_FLOW_GLOBAL] = {
      memory: emptyVerificationState(),
      backend: "unknown",
    };
  }
  return scope[VERIFICATION_FLOW_GLOBAL];
}

export function resetVerificationFlowRepository(): void {
  const store = verificationRepositoryGlobal();
  store.memory = emptyVerificationState();
  store.backend = "unknown";
}

const supabaseConfigured = isSupabaseAdminConfigured;

async function resolveBackend(): Promise<"supabase" | "memory"> {
  const store = verificationRepositoryGlobal();
  if (store.backend !== "unknown") return store.backend;
  if (!supabaseConfigured()) {
    store.backend = "memory";
    return store.backend;
  }
  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("verify_flows")
      .select("id")
      .limit(1);
    store.backend = error ? "memory" : "supabase";
  } catch {
    store.backend = "memory";
  }
  return store.backend;
}

function nullableId(value: unknown): string | null {
  const id = String(value || "").trim();
  return id || null;
}

function mapFlow(row: Record<string, unknown>): VerificationFlow {
  const topic = String(row.topic || "");
  return {
    id: String(row.id),
    ownerUserId: String(row.owner_user_id || ""),
    organizationId: String(row.organization_id || "") || undefined,
    name: String(row.name || "").trim() || topic,
    topic,
    questions: normalizeQuestionPool(row.questions),
    artifacts: parseFlowArtifacts(row.artifacts),
    exactProblemOnCanvas: parseExactProblemOnCanvas(row.exact_problem_on_canvas),
    openingCanvasScene: parseFlowOpeningCanvasSceneForKind(
      "verification",
      row.opening_canvas_scene,
    ),
    generateProblemOnOpen: parseExactProblemOnCanvas(row.generate_problem_on_open),
    durationMinutes: flowCountdownMinutes(row.duration_minutes),
    actionCatalog: parseLearningModelSize(row.action_catalog),
    unsysModelSeed: parseFlowUnsysSeed(row.unsys_model_seed),
    embeddingsProblemId: String(row.embeddings_problem_id || "").trim() || null,
    embeddingsProblemVersion: parseProblemVersion(row.embeddings_problem_version),
    embeddingsTags: Array.isArray(row.embeddings_tags)
      ? row.embeddings_tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    embeddingsStartingCanvas: row.embeddings_starting_canvas ?? null,
    embeddingsVisibility: String(row.embeddings_visibility || "").trim() || null,
    commands: parseProblemCommandsConfig(row.commands, { strict: false }),
    enforcedChannels: parseFlowEnforcedChannels(row.enforced_channels),
    protocolSettingId: parseProtocolSettingId(row.protocol_setting_id),
    requireStudyCode: parseRequireStudyCode(row.require_study_code),
    publicToken: String(row.public_token || ""),
    createdAt: String(row.created_at || ""),
    updatedAt: String(row.updated_at || ""),
    archivedAt: flowArchivedAtFromRow(row),
    contentRevision: Math.max(1, Math.round(Number(row.content_revision) || 1)),
  };
}

function mapResultFromAnswer(
  flowId: string,
  answer: Record<string, unknown>,
  embedding: number[] | null,
): VerificationFlowResult {
  const source = answer.source === "skill" ? "skill" : "runner";
  return {
    id: String(answer.id || ""),
    flowId,
    identity: String(answer.identity || ""),
    source,
    questionId: answer.questionId ? String(answer.questionId) : null,
    prompt: String(answer.prompt || ""),
    embedding,
    createdAt: String(answer.createdAt || ""),
  };
}

async function loadSupabaseState(filter: {
  ownerUserId?: string;
  flowId?: string;
  publicToken?: string;
}): Promise<VerificationState> {
  const supabase = createAdminClient();
  let flowQuery = supabase.from("verify_flows").select("*");
  if (filter.flowId) flowQuery = flowQuery.eq("id", filter.flowId);
  else if (filter.publicToken) flowQuery = flowQuery.eq("public_token", filter.publicToken);
  else if (filter.ownerUserId) flowQuery = flowQuery.eq("owner_user_id", filter.ownerUserId);
  const { data: flowRows, error } = await flowQuery;
  if (error) throw new Error(error.message);
  const flows = (flowRows || []).map((row) => mapFlow(row as Record<string, unknown>));
  const ids = flows.map((flow) => flow.id);
  if (ids.length === 0) return emptyVerificationState();
  const { data: sessionRows } = await supabase
    .from("sessions")
    .select("id, verify_flow_id, identity, result")
    .eq("kind", "verify")
    .in("verify_flow_id", ids);
  const identityRows = (sessionRows || [])
    .filter((row) => row.identity)
    .map((row) => ({ flow_id: row.verify_flow_id, identity: row.identity }));
  const results: VerificationFlowResult[] = [];
  for (const row of sessionRows || []) {
    const parsed = row.result && typeof row.result === "object" ? (row.result as Record<string, unknown>) : null;
    const answers = Array.isArray(parsed?.answers) ? parsed.answers : [];
    for (const answer of answers) {
      if (!answer || typeof answer !== "object") continue;
      results.push(
        mapResultFromAnswer(
          String(row.verify_flow_id || ""),
          answer as Record<string, unknown>,
          null,
        ),
      );
    }
  }
  return {
    flows,
    identities: (identityRows || []).map((row) => ({
      flowId: String((row as { flow_id: string }).flow_id),
      identity: String((row as { identity: string }).identity),
    })),
    results,
  };
}

async function persistCommand(
  command: VerificationCommand,
  value: Extract<VerificationCommandResult, { ok: true }>,
): Promise<{ sessionId?: string; privateToken?: string } | void> {
  const supabase = createAdminClient();
  if (command.type === "create" && value.flow) {
    const { error } = await writeVerificationFlow(supabase, "insert", value.flow.id, {
      id: value.flow.id,
      owner_user_id: nullableId(value.flow.ownerUserId),
      organization_id: nullableId(value.flow.organizationId),
      name: value.flow.name,
      topic: value.flow.topic,
      questions: value.flow.questions,
      artifacts: serializeFlowArtifacts(value.flow.artifacts),
      exact_problem_on_canvas: value.flow.exactProblemOnCanvas,
      opening_canvas_scene: value.flow.openingCanvasScene,
      generate_problem_on_open: value.flow.generateProblemOnOpen,
      duration_minutes: value.flow.durationMinutes,
      action_catalog: value.flow.actionCatalog,
      unsys_model_seed: serializeFlowUnsysSeed(value.flow.unsysModelSeed),
      embeddings_problem_id: nullableId(value.flow.embeddingsProblemId),
      embeddings_problem_version: value.flow.embeddingsProblemVersion ?? null,
      embeddings_tags: value.flow.embeddingsTags ?? [],
      commands: serializeProblemCommandsConfig(value.flow.commands),
      enforced_channels: serializeFlowEnforcedChannels(value.flow.enforcedChannels),
      protocol_setting_id: parseProtocolSettingId(value.flow.protocolSettingId),
      require_study_code: Boolean(value.flow.requireStudyCode),
      public_token: value.flow.publicToken,
      created_at: value.flow.createdAt,
      updated_at: value.flow.updatedAt,
      content_revision: value.flow.contentRevision,
    });
    if (error) throw new Error(error.message);
    return;
  }
  if (command.type === "update" && value.flow) {
    const { error } = await writeVerificationFlow(supabase, "update", value.flow.id, {
      name: value.flow.name,
      topic: value.flow.topic,
      questions: value.flow.questions,
      artifacts: serializeFlowArtifacts(value.flow.artifacts),
      exact_problem_on_canvas: value.flow.exactProblemOnCanvas,
      opening_canvas_scene: value.flow.openingCanvasScene,
      generate_problem_on_open: value.flow.generateProblemOnOpen,
      duration_minutes: value.flow.durationMinutes,
      action_catalog: value.flow.actionCatalog,
      unsys_model_seed: serializeFlowUnsysSeed(value.flow.unsysModelSeed),
      embeddings_problem_id: nullableId(value.flow.embeddingsProblemId),
      embeddings_problem_version: value.flow.embeddingsProblemVersion ?? null,
      embeddings_tags: value.flow.embeddingsTags ?? [],
      commands: serializeProblemCommandsConfig(value.flow.commands),
      enforced_channels: serializeFlowEnforcedChannels(value.flow.enforcedChannels),
      protocol_setting_id: parseProtocolSettingId(value.flow.protocolSettingId),
      require_study_code: Boolean(value.flow.requireStudyCode),
      content_revision: value.flow.contentRevision,
      updated_at: value.flow.updatedAt,
    });
    if (error) throw new Error(error.message);
    return;
  }
  if (command.type === "remove" && value.flow) {
    const { error } = await writeVerificationFlow(supabase, "update", command.flowId, {
      archived_at: value.flow.archivedAt,
      updated_at: value.flow.updatedAt,
    });
    if (error) throw new Error(error.message);
    return;
  }
  if (command.type === "claim" && value.identity) {
    const { data: flow } = await supabase
      .from("verify_flows")
      .select("*")
      .eq("id", command.flowId)
      .maybeSingle();
    const owner = inviteFlowSessionOwner({
      flowOwnerUserId: String(flow?.owner_user_id || ""),
    });
    const mapped = flow ? mapFlow(flow as Record<string, unknown>) : null;
    const topic = String(mapped?.topic || "").trim();
    const privateToken = randomBytes(32).toString("hex");
    const privateTokenHash = hashPrivateToken(privateToken);
    const pin = mapped ? pinFromFlow(mapped) : null;
    const pinFields = sessionProblemPinFields(pin);
    const { data: inserted, error } = await supabase
      .from("sessions")
      .insert({
        kind: "verify",
        problem: mapped?.exactProblemOnCanvas && topic ? topic : "Verify",
        status: "pending",
        user_id: owner.user_id,
        organization_id: flow?.organization_id ?? null,
        verify_flow_id: command.flowId,
        identity: value.identity,
        access_mode: "private",
        private_token_hash: privateTokenHash,
        ...pinFields,
        guest_link: mergeProblemPinJson({}, pin) as Json,
        result: mergeProblemPinJson(
          {
            kind: "verify",
            projectedPolicy: null,
            knowledgeRegionId: null,
            answers: [],
          },
          pin,
        ) as Json,
        metadata: withStudyCodeMetadata(
          withEnforcedChannelsMetadata(
            withFlowLinkMetadata(
              mergeProblemPinJson(
                {
                  ...(mapped?.exactProblemOnCanvas ? { exactProblemOnCanvas: true } : {}),
                  ...(mapped?.openingCanvasScene
                    ? { openingCanvasScene: mapped.openingCanvasScene }
                    : {}),
                  ...(mapped?.generateProblemOnOpen ? { generateProblemOnOpen: true } : {}),
                  activity_revision: mapped?.contentRevision ?? 1,
                },
                pin,
              ),
              {
                id: command.flowLinkId,
                label: command.flowLinkLabel,
              },
            ),
            parseFlowEnforcedChannels(mapped?.enforcedChannels),
          ),
          command.studyCode || command.identity,
        ) as unknown as Json,
      })
      .select("id")
      .single();
    if (error) {
      throw new Error(error.message);
    }
    const sessionId = inserted?.id ? String(inserted.id) : undefined;
    if (sessionId) {
      rememberInvokeSession({
        id: sessionId,
        identity: value.identity,
        verifyFlowId: command.flowId,
        privateToken,
      });
    }
    return {
      sessionId,
      privateToken,
    };
  }
  if (command.type === "addResult" && value.result) {
    const answer = {
      id: value.result.id,
      identity: value.result.identity,
      source: value.result.source,
      questionId: value.result.questionId,
      prompt: value.result.prompt,
      createdAt: value.result.createdAt,
    };
    const { data: existingRows } = await supabase
      .from("sessions")
      .select("id, result, user_id")
      .eq("kind", "verify")
      .eq("verify_flow_id", value.result.flowId)
      .eq("identity", value.result.identity)
      .order("created_at", { ascending: false })
      .limit(1);
    const existing = existingRows?.[0] ?? null;
    const previous =
      existing?.result && typeof existing.result === "object"
        ? (existing.result as Record<string, unknown>)
        : {};
    const answers = Array.isArray(previous.answers) ? [...previous.answers, answer] : [answer];
    const result = {
      kind: "verify",
      projectedPolicy: previous.projectedPolicy ?? null,
      knowledgeRegionId: previous.knowledgeRegionId ?? null,
      answers,
    } as unknown as Json;
    if (existing?.id) {
      const { error } = await supabase.from("sessions").update({ result }).eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { data: flow } = await supabase
        .from("verify_flows")
        .select("owner_user_id")
        .eq("id", value.result.flowId)
        .maybeSingle();
      if (!flow?.owner_user_id) {
        throw new Error("Verification flow owner not found");
      }
      const { error } = await supabase.from("sessions").insert({
        kind: "verify",
        problem: "Verify",
        status: "completed",
        user_id: flow.owner_user_id,
        verify_flow_id: value.result.flowId,
        identity: value.result.identity,
        result,
      });
      if (error) throw new Error(error.message);
    }
    if (Array.isArray(value.result.embedding) && value.result.embedding.length > 0) {
      const sessionId = existing?.id;
      const ownerUserId = existing?.user_id;
      await supabase.from("session_embeddings").insert({
        id: randomUUID(),
        flow_kind: "verify",
        flow_id: value.result.flowId,
        run_id: sessionId || value.result.id,
        identity: value.result.identity,
        source: value.result.source,
        embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
        dim: value.result.embedding.length,
        vector: value.result.embedding as unknown as Json,
        raw: { prompt: value.result.prompt, questionId: value.result.questionId } as unknown as Json,
        owner_user_id: ownerUserId || null,
        session_id: sessionId || null,
      });
    }
  }
}

async function stateFor(command: VerificationCommand): Promise<VerificationState> {
  if ((await resolveBackend()) === "memory") return verificationRepositoryGlobal().memory;
  if (command.type === "create") {
    return loadSupabaseState({
      ownerUserId: command.ownerUserId,
    });
  }
  return loadSupabaseState({ flowId: command.flowId });
}

export async function runVerificationCommand(
  command: VerificationCommand,
): Promise<VerificationCommandResult & { sessionId?: string; privateToken?: string }> {
  const state = await stateFor(command);
  const next = applyVerificationCommand(state, command);
  if (!next.ok) return next;
  if ((await resolveBackend()) === "memory") {
    verificationRepositoryGlobal().memory = next.state;
    if (command.type === "claim") {
      const sessionId = randomUUID();
      const privateToken = randomBytes(32).toString("hex");
      rememberInvokeSession({
        id: sessionId,
        identity: command.identity,
        verifyFlowId: command.flowId,
        privateToken,
      });
      return {
        ...next,
        sessionId,
        privateToken,
      };
    }
    return next;
  }
  const persisted = await persistCommand(command, next);
  return persisted ? { ...next, ...persisted } : next;
}

function presentFlow(flow: VerificationFlow): VerificationFlow {
  return {
    ...flow,
    durationMinutes: flowCountdownMinutes(flow.durationMinutes),
    actionCatalog: parseLearningModelSize(flow.actionCatalog),
  };
}

async function writeVerificationFlow(
  supabase: ReturnType<typeof createAdminClient>,
  mode: "insert" | "update",
  id: string,
  row: Record<string, unknown>,
): Promise<{ error: { message: string } | null }> {
  return writeFlowRowWithOptionalColumns(
    (body) =>
      mode === "insert"
        ? supabase.from("verify_flows").insert(body as TableInsert<"verify_flows">)
        : supabase.from("verify_flows").update(body as TableUpdate<"verify_flows">).eq("id", id),
    row,
    [
      "name",
      "action_catalog",
      "duration_minutes",
      "owner_user_id",
      "organization_id",
      "archived_at",
      "artifacts",
      "exact_problem_on_canvas",
      "opening_canvas_scene",
      "generate_problem_on_open",
      "unsys_model_seed",
      "embeddings_problem_id",
      "embeddings_problem_version",
      "embeddings_content_hash",
      "embeddings_published_at",
      "embeddings_draft_hash",
      "embeddings_visibility",
      "embeddings_tags",
      "embeddings_starting_canvas",
      "commands",
      "enforced_channels",
      "canvas_capture",
      "protocol_setting_id",
      "require_study_code",
      "content_revision",
    ],
  );
}

export async function getVerificationFlowById(flowId: string): Promise<VerificationFlow | null> {
  const id = String(flowId || "").trim();
  if (!id) return null;
  if ((await resolveBackend()) === "memory") {
    const flow = verificationRepositoryGlobal().memory.flows.find((item) => item.id === id);
    return flow ? presentFlow(flow) : null;
  }
  const state = await loadSupabaseState({ flowId: id });
  const flow = state.flows.find((item) => item.id === id);
  return flow ? presentFlow(flow) : null;
}

export async function listVerificationFlowsForOwnerUserId(
  ownerUserId: string,
): Promise<VerificationFlow[]> {
  const userId = String(ownerUserId || "").trim();
  if (!userId) return [];
  if ((await resolveBackend()) === "memory") {
    return listedAuthorFlows(
      verificationRepositoryGlobal().memory.flows.filter((flow) => flow.ownerUserId === userId),
    ).map(presentFlow);
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("verify_flows")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !Array.isArray(data)) return [];
  return listedAuthorFlows(
    data.map((row) => presentFlow(mapFlow(row as Record<string, unknown>))),
  );
}

export async function listVerificationFlowsForDashboard(input: {
  ownerUserId: string;
  organizationId?: string | null;
}): Promise<VerificationFlow[]> {
  const userId = String(input.ownerUserId || "").trim();
  const organizationId = String(input.organizationId || "").trim();
  if (!userId && !organizationId) return [];
  if ((await resolveBackend()) === "memory") {
    return listedAuthorFlows(
      verificationRepositoryGlobal().memory.flows.filter((flow) => {
        if (organizationId) {
          const flowOrg = String(flow.organizationId || "").trim();
          if (flowOrg) return flowOrg === organizationId;
          return userId ? flow.ownerUserId === userId : false;
        }
        return flow.ownerUserId === userId;
      }),
    ).map(presentFlow);
  }
  const supabase = createAdminClient();
  let query = supabase.from("verify_flows").select("*").order("created_at", { ascending: false });
  query = organizationId
    ? query.eq("organization_id", organizationId)
    : query.eq("owner_user_id", userId);
  const { data, error } = await query;
  if (error && organizationId && isMissingOrganizationIdColumn(error)) {
    return listVerificationFlowsForOwnerUserId(userId);
  }
  if (error || !Array.isArray(data)) return [];
  return listedAuthorFlows(
    data.map((row) => presentFlow(mapFlow(row as Record<string, unknown>))),
  );
}

export async function listVerificationResultsForFlowId(
  flowId: string,
): Promise<VerificationFlowResult[]> {
  const id = String(flowId || "").trim();
  if (!id) return [];
  if ((await resolveBackend()) === "memory") {
    return verificationRepositoryGlobal().memory.results.filter((result) => result.flowId === id);
  }
  const state = await loadSupabaseState({ flowId: id });
  return state.results;
}

export async function getVerificationFlowByToken(token: string): Promise<VerificationFlow | null> {
  const publicToken = String(token || "").trim();
  if (!publicToken) return null;
  const flow =
    (await resolveBackend()) === "memory"
      ? flowByPublicToken(verificationRepositoryGlobal().memory, publicToken)
      : flowByPublicToken(await loadSupabaseState({ publicToken }), publicToken);
  if (flow) return presentFlow(flow);
  const link = await getFlowLinkByToken(publicToken);
  if (!link || link.flowKind !== "verification") return null;
  return getVerificationFlowById(link.flowId);
}

export async function claimPublicIdentity(
  token: string,
  identity: string,
  opts?: { runnerUserId?: string | null; studyCode?: string | null },
) {
  const flow = await getVerificationFlowByToken(token);
  if (!flow) return { ok: false as const, reason: "not_found" };
  if (!flowHasPublishedProblemVersion(flow)) {
    return { ok: false as const, reason: "unpublished", message: UNPUBLISHED_LEARNER_LAUNCH_MESSAGE };
  }
  const link = await getFlowLinkByToken(token);
  const studyCode = normalizeStudyCode(opts?.studyCode) || normalizeStudyCode(identity);
  const claimed = await runVerificationCommand({
    type: "claim",
    flowId: flow.id,
    identity,
    studyCode,
    runnerUserId: opts?.runnerUserId,
    flowLinkLabel: link?.label ?? null,
    flowLinkId: link?.id ?? null,
  });
  if (!claimed.ok) return { ok: false as const, reason: claimed.reason };
  const choices = startChoicesForFlow(flow);
  return {
    ok: true as const,
    flow,
    identity: claimed.identity,
    studyCode,
    choices,
    sessionId: claimed.sessionId ?? null,
    privateToken: claimed.privateToken ?? null,
  };
}

export async function addPublicFlowResult(input: {
  token: string;
  identity: string;
  source: "runner" | "skill";
  prompt: string;
  questionId?: string | null;
  embedding?: number[] | null;
}) {
  const flow = await getVerificationFlowByToken(input.token);
  if (!flow) return { ok: false as const, reason: "not_found" };
  return runVerificationCommand({
    type: "addResult",
    flowId: flow.id,
    identity: input.identity,
    source: input.source,
    prompt: input.prompt,
    questionId: input.questionId,
    embedding: input.embedding,
  });
}
