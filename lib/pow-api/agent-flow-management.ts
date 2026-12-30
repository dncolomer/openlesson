/**
 * Public agent protocol CRUD — same knowledge-verification store
 * as the Protocol API.
 */

import {
  acceptProtocolPublish,
  emptyProtocolDraft,
  flowAuthoringSource,
  parseExactProblemOnCanvas,
  protocolChallengeFromUnknown,
  rejectedProtocolKind,
  type FlowAuthoringSource,
} from "@/lib/product-flow";
import {
  isProtocolSettingsError,
  parseProtocolSettingId,
} from "@/lib/organization/protocol-settings";
import { assertProtocolSettingInOrg } from "@/lib/organization/protocol-settings-store";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  presentPublicFlowArtifacts,
  type FlowArtifact,
  type PublicFlowArtifact,
} from "@/lib/protocols/flow-artifacts";
import {
  parseFlowEnforcedChannels,
  type FlowEnforcedChannels,
} from "@/lib/flow-channels";
import { parseRequireStudyCode } from "@/lib/study-code";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import { serializeFlowUnsysSeed } from "@/lib/flow-unsys-seed";
import {
  CommandConfigError,
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
  type ProblemCommandsConfig,
} from "@/lib/extended-commands";
import { normalizeFlowcfgTags } from "@/lib/flowcfg-embeddings-api";
import { parseProblemVersion } from "@/lib/problems/session-pin";
import {
  assertNoTreeAuthorship,
  catalogProblemIdFromBody,
  catalogTitleAndStatement,
  prepareAgentProtocol,
  professorTraceFromBody,
  TREE_AUTHORSHIP_REJECTED,
  type PresentedPrepareProblem,
} from "./agent-protocol-journey";
import {
  parseProtocolLaunchIdentity,
  verificationFlowLaunchPath,
  verificationFlowLaunchUrl,
} from "@/lib/protocols/verification-flow";
import {
  getVerificationFlowById,
  listVerificationFlowsForDashboard,
  listVerificationFlowsForOwnerUserId,
  runVerificationCommand,
} from "@/lib/protocols/verification-flow-repository";
import type { AuthContext } from "./types";

export type PresentedAgentProtocol = {
  id: string;
  name: string;
  challenge: string;
  questions: string[];
  artifacts: PublicFlowArtifact[];
  duration_minutes: number | null;
  action_catalog: number | null;
  authoring_source: FlowAuthoringSource;
  exact_problem_on_canvas: boolean;
  generate_problem_on_open: boolean;
  opening_canvas_scene: IleWorkCanvasScene | null;
  unsys_model_seed: Record<string, unknown> | null;
  commands: Record<string, unknown> | null;
  enforced_channels: FlowEnforcedChannels;
  activity_id: string;
  public_token: string;
  owner_user_id: string | null;
  organization_id: string | null;
  protocol_setting_id: string | null;
  require_study_code: boolean;
  embeddings_problem_id: string | null;
  reference_source?: "reference" | "generated" | null;
  embeddings_problem_version?: number | null;
  tags?: string[];
  prepare_problem?: PresentedPrepareProblem;
  created_at: string;
  updated_at: string;
  content_revision: number;
};

/** @deprecated Use PresentedAgentProtocol. */
export type PresentedAgentFlow = PresentedAgentProtocol;

function ownerUserId(auth: AuthContext): string {
  const id = String(auth.user_id || "").trim();
  if (!id) throw new Error("No user available to own this protocol");
  return id;
}

function optionalWorkspaceId(value: unknown): string | undefined {
  const id = String(value || "").trim();
  return id || undefined;
}

function presentWorkspaceId(value: string | null | undefined): string | null {
  const id = String(value || "").trim();
  return id || null;
}

function questionsFrom(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && "text" in item) {
        return String((item as { text?: unknown }).text || "").trim();
      }
      return "";
    })
    .filter(Boolean);
}

function presentWizardFields(flow: {
  challenge?: string | null;
  topic?: string | null;
  artifacts?: unknown;
  exactProblemOnCanvas?: boolean;
  generateProblemOnOpen?: boolean;
  openingCanvasScene?: unknown;
  unsysModelSeed?: unknown;
  commands?: unknown;
  enforcedChannels?: unknown;
}): Pick<
  PresentedAgentProtocol,
  | "authoring_source"
  | "exact_problem_on_canvas"
  | "generate_problem_on_open"
  | "opening_canvas_scene"
  | "unsys_model_seed"
  | "commands"
  | "enforced_channels"
> {
  const openingCanvasScene = parseFlowOpeningCanvasScene(flow.openingCanvasScene);
  const authoring_source = flowAuthoringSource({
    challenge: flow.challenge,
    topic: flow.topic,
    generateProblemOnOpen: false,
    artifacts: [],
    openingCanvasScene,
  });
  return {
    authoring_source,
    exact_problem_on_canvas: parseExactProblemOnCanvas(flow.exactProblemOnCanvas),
    generate_problem_on_open: false,
    opening_canvas_scene: openingCanvasScene,
    unsys_model_seed: serializeFlowUnsysSeed(flow.unsysModelSeed),
    commands: serializeProblemCommandsConfig(
      parseProblemCommandsConfig(flow.commands, { strict: false }),
    ),
    enforced_channels: parseFlowEnforcedChannels(flow.enforcedChannels),
  };
}

export function presentAgentProtocol(flow: {
  id: string;
  name: string;
  topic: string;
  questions: unknown;
  artifacts?: FlowArtifact[];
  durationMinutes?: number;
  actionCatalog: number;
  exactProblemOnCanvas?: boolean;
  generateProblemOnOpen?: boolean;
  unsysModelSeed?: unknown;
  commands?: unknown;
  enforcedChannels?: unknown;
  openingCanvasScene?: unknown;
  protocolSettingId?: string | null;
  requireStudyCode?: boolean;
  embeddingsProblemId?: string | null;
  embeddingsProblemVersion?: number | null;
  embeddingsTags?: string[];
  publicToken: string;
  ownerUserId?: string;
  organizationId?: string;
  createdAt: string;
  updatedAt: string;
  contentRevision?: number;
}): PresentedAgentProtocol {
  const challenge = String(flow.topic || "").trim();
  return {
    id: flow.id,
    name: flow.name,
    challenge,
    questions: questionsFrom(flow.questions),
    artifacts: presentPublicFlowArtifacts(flow.artifacts),
    duration_minutes: flow.durationMinutes ?? null,
    action_catalog: flow.actionCatalog,
    ...presentWizardFields({ ...flow, challenge, topic: challenge }),
    activity_id: flow.id,
    public_token: flow.publicToken,
    owner_user_id: flow.ownerUserId || null,
    organization_id: presentWorkspaceId(flow.organizationId),
    protocol_setting_id: parseProtocolSettingId(flow.protocolSettingId),
    require_study_code: flow.requireStudyCode === true,
    embeddings_problem_id: String(flow.embeddingsProblemId || "").trim() || null,
    embeddings_problem_version: parseProblemVersion(flow.embeddingsProblemVersion),
    tags: flow.embeddingsTags ?? [],
    created_at: flow.createdAt,
    updated_at: flow.updatedAt,
    content_revision: Math.max(1, Math.round(Number(flow.contentRevision) || 1)),
  };
}

function publishReason(reason: string): string {
  if (reason === "name_required") return "name is required";
  if (reason === "challenge_required" || reason === "topic_required") {
    return "challenge is required";
  }
  return reason;
}

function optionalNumber(primary: unknown, fallback: unknown): number | undefined {
  if (primary === undefined && fallback === undefined) return undefined;
  const value = Number(primary ?? fallback);
  return Number.isFinite(value) ? value : undefined;
}

function optionalBoolean(primary: unknown, fallback: unknown): boolean | undefined {
  if (primary === undefined && fallback === undefined) return undefined;
  return parseExactProblemOnCanvas(primary ?? fallback);
}

function commandsFromBody(
  body: Record<string, unknown>,
): ProblemCommandsConfig | null | undefined {
  if (
    body.commands === undefined &&
    body.sidePanel === undefined &&
    body.side_panel === undefined
  ) {
    return undefined;
  }
  const raw = body.commands;
  const wrapped =
    raw && typeof raw === "object" && !Array.isArray(raw) && "commands" in (raw as object)
      ? {
          ...(raw as Record<string, unknown>),
          sidePanel:
            (raw as { sidePanel?: unknown; side_panel?: unknown }).sidePanel ??
            (raw as { side_panel?: unknown }).side_panel ??
            body.sidePanel ??
            body.side_panel,
        }
      : {
          commands: raw ?? [],
          sidePanel: body.sidePanel ?? body.side_panel,
        };
  try {
    return parseProblemCommandsConfig(wrapped, { strict: true });
  } catch (error) {
    if (error instanceof CommandConfigError) throw new Error(error.message);
    throw error;
  }
}

export function parseAgentFlowKind(value: unknown): null {
  void value;
  return null;
}

function assertNoRetiredKind(body: Record<string, unknown>): void {
  const kind = body.kind ?? body.type ?? body.product;
  if (rejectedProtocolKind(kind)) {
    throw new Error("Only knowledge verification protocols are supported");
  }
}

export type ListAgentProtocolsInput = {
  ownerUserId: string;
  organizationId?: string | null;
};

export type ListAgentFlowsInput = ListAgentProtocolsInput & { kind?: unknown };

export async function listAgentProtocols(
  input: ListAgentProtocolsInput,
): Promise<PresentedAgentProtocol[]> {
  const ownerUserId = String(input.ownerUserId || "").trim();
  const organizationId = optionalWorkspaceId(input.organizationId);
  const verification = organizationId
    ? await listVerificationFlowsForDashboard({
        ownerUserId,
        organizationId,
      })
    : await listVerificationFlowsForOwnerUserId(ownerUserId);
  const presented = verification.map(presentAgentProtocol);
  if (organizationId) {
    return presented.filter(
      (flow) => !flow.organization_id || flow.organization_id === organizationId,
    );
  }
  if (!ownerUserId) return presented;
  return presented.filter((flow) => flow.owner_user_id === ownerUserId);
}

export async function listAgentFlows(
  input: ListAgentFlowsInput,
): Promise<PresentedAgentProtocol[]> {
  if (rejectedProtocolKind(input.kind)) {
    throw new Error("Only knowledge verification protocols are supported");
  }
  return listAgentProtocols(input);
}

export async function getAgentProtocol(
  _workspaceId: string | null | undefined,
  protocolId: string,
  ownerUserId?: string,
  organizationId?: string | null,
): Promise<PresentedAgentProtocol | null> {
  const owner = String(ownerUserId || "").trim();
  const org = optionalWorkspaceId(organizationId);
  const verification = await getVerificationFlowById(protocolId);
  const presented = verification ? presentAgentProtocol(verification) : null;
  if (!presented) return null;
  if (org) {
    if (presented.organization_id && presented.organization_id !== org) return null;
    if (!presented.organization_id && owner && presented.owner_user_id !== owner) return null;
    return presented;
  }
  if (owner && presented.owner_user_id !== owner) return null;
  return presented;
}

export type PresentedProtocolLaunchUrl = {
  activity_id: string;
  protocol_id: string;
  url: string;
  path: string;
  identity: string | null;
};

export async function getAgentProtocolUrl(
  _workspaceId: string | null | undefined,
  protocolId: string,
  ownerUserId: string | undefined,
  organizationId: string | null | undefined,
  origin: string,
  identitySource?: Record<string, unknown> | null,
): Promise<PresentedProtocolLaunchUrl | null> {
  const protocol = await getAgentProtocol(
    null,
    protocolId,
    ownerUserId,
    organizationId,
  );
  if (!protocol) return null;
  const identity = parseProtocolLaunchIdentity(identitySource ?? undefined) || null;
  return {
    activity_id: protocol.id,
    protocol_id: protocol.id,
    url: verificationFlowLaunchUrl(origin, protocol.public_token, identity),
    path: verificationFlowLaunchPath(protocol.public_token, identity),
    identity,
  };
}

export async function getAgentFlow(
  _workspaceId: string | null | undefined,
  flowId: string,
  ownerUserId?: string,
): Promise<PresentedAgentProtocol | null> {
  return getAgentProtocol(null, flowId, ownerUserId);
}

export async function generateAgentFlowUnsysSeed(
  _body: Record<string, unknown>,
): Promise<{ model: unknown; unsys_model_seed: Record<string, unknown> | null }> {
  void _body;
  throw new Error(TREE_AUTHORSHIP_REJECTED);
}

export async function createAgentProtocol(
  auth: AuthContext,
  _workspaceId: string | null | undefined,
  body: Record<string, unknown>,
  organizationId: string,
): Promise<PresentedAgentProtocol> {
  assertNoRetiredKind(body);
  assertNoTreeAuthorship(body);
  const owner = ownerUserId(auth);
  const catalogProblemId = catalogProblemIdFromBody(body);
  const catalog = catalogProblemId ? await catalogTitleAndStatement(catalogProblemId) : null;
  const name = String(body.name || catalog?.title || "").trim();
  const challenge = protocolChallengeFromUnknown(body) || catalog?.statement || "";
  void body.artifacts;
  void body.files;
  const unsysModelSeed = null;
  const draft = {
    ...emptyProtocolDraft(),
    name,
    challenge,
    artifacts: [],
    actionCatalog: optionalNumber(body.action_catalog, body.actionCatalog) ?? 4,
    durationMinutes: optionalNumber(body.duration_minutes, body.durationMinutes) ?? 15,
    exactProblemOnCanvas: parseExactProblemOnCanvas(
      body.exact_problem_on_canvas ?? body.exactProblemOnCanvas,
    ),
    openingCanvasScene: parseFlowOpeningCanvasScene(
      body.opening_canvas_scene ?? body.openingCanvasScene,
    ),
    generateProblemOnOpen: false,
    unsysModelSeed,
    commands: commandsFromBody(body) ?? null,
    enforcedChannels: parseFlowEnforcedChannels(
      body.enforced_channels ?? body.enforcedChannels,
    ),
    protocolSettingId: parseProtocolSettingId(
      body.protocol_setting_id ?? body.protocolSettingId,
    ),
    requireStudyCode: parseRequireStudyCode(
      body.require_study_code ?? body.requireStudyCode,
    ),
  };
  const accepted = acceptProtocolPublish(draft);
  if (!accepted.ok) throw new Error(publishReason(accepted.reason));
  let protocolSettingId = accepted.protocolSettingId;
  try {
    protocolSettingId = await assertProtocolSettingInOrg(
      createAdminClient(),
      organizationId,
      accepted.protocolSettingId,
    );
  } catch (error) {
    if (isProtocolSettingsError(error)) throw new Error(error.message);
    throw error;
  }

  const created = await runVerificationCommand({
    type: "create",
    ownerUserId: owner,
    organizationId,
    name: accepted.name,
    topic: accepted.challenge,
    artifacts: accepted.artifacts,
    exactProblemOnCanvas: accepted.exactProblemOnCanvas,
    openingCanvasScene: accepted.openingCanvasScene,
    generateProblemOnOpen: accepted.generateProblemOnOpen,
    durationMinutes: accepted.durationMinutes,
    actionCatalog: accepted.actionCatalog,
    unsysModelSeed: accepted.unsysModelSeed,
    commands: accepted.commands,
    enforcedChannels: accepted.enforcedChannels,
    protocolSettingId,
    requireStudyCode: accepted.requireStudyCode,
    embeddingsProblemId: catalog?.id ?? null,
  });
  if (!created.ok || !created.flow) {
    throw new Error(created.ok ? "create_failed" : created.reason);
  }
  const draftOnly = body.draft_only === true || body.draftOnly === true;
  const correction = body.correction === true;
  const tags = body.tags === undefined ? created.flow.embeddingsTags : normalizeFlowcfgTags(body.tags);
  const prepared = await prepareAgentProtocol({
    protocol: presentAgentProtocol({ ...created.flow, embeddingsTags: tags }),
    catalogProblemId: catalog?.id ?? null,
    professorRaw: professorTraceFromBody(body),
    draftOnly,
    correction,
  });
  return presentPreparedProtocol({
    protocolId: created.flow.id,
    ownerUserId: owner,
    organizationId,
    prepared,
  });
}

export async function createAgentFlow(
  auth: AuthContext,
  workspaceId: string | null | undefined,
  body: Record<string, unknown>,
  organizationId: string,
): Promise<PresentedAgentProtocol> {
  return createAgentProtocol(auth, workspaceId, body, organizationId);
}

export async function updateAgentProtocol(
  auth: AuthContext,
  workspaceId: string | null | undefined,
  protocolId: string,
  body: Record<string, unknown>,
  organizationId: string,
): Promise<PresentedAgentProtocol> {
  assertNoRetiredKind(body);
  assertNoTreeAuthorship(body);
  const owner = ownerUserId(auth);
  const existing = await getAgentProtocol(workspaceId, protocolId, owner, organizationId);
  if (!existing) throw new Error("Protocol not found.");
  const name = body.name === undefined ? undefined : String(body.name || "").trim();
  const challenge =
    body.challenge === undefined &&
    body.problem === undefined &&
    body.topic === undefined &&
    body.goal === undefined
      ? undefined
      : protocolChallengeFromUnknown(body);
  const artifacts =
    body.artifacts === undefined && body.files === undefined ? undefined : [];
  void existing.artifacts;
  const durationMinutes = optionalNumber(body.duration_minutes, body.durationMinutes);
  const actionCatalog = optionalNumber(body.action_catalog, body.actionCatalog);
  const exactProblemOnCanvas = optionalBoolean(
    body.exact_problem_on_canvas,
    body.exactProblemOnCanvas,
  );
  void body.generate_problem_on_open;
  void body.generateProblemOnOpen;
  const generateProblemOnOpen = false;
  const openingCanvasScene =
    body.opening_canvas_scene === undefined && body.openingCanvasScene === undefined
      ? undefined
      : parseFlowOpeningCanvasScene(
          body.opening_canvas_scene ?? body.openingCanvasScene,
        );
  const unsysModelSeed = undefined;
  const enforcedChannels =
    body.enforced_channels === undefined && body.enforcedChannels === undefined
      ? undefined
      : parseFlowEnforcedChannels(body.enforced_channels ?? body.enforcedChannels);
  const protocolSettingIdRaw =
    body.protocol_setting_id === undefined && body.protocolSettingId === undefined
      ? undefined
      : parseProtocolSettingId(body.protocol_setting_id ?? body.protocolSettingId);
  let protocolSettingId = protocolSettingIdRaw;
  if (protocolSettingIdRaw !== undefined) {
    try {
      protocolSettingId = await assertProtocolSettingInOrg(
        createAdminClient(),
        organizationId,
        protocolSettingIdRaw,
      );
    } catch (error) {
      if (isProtocolSettingsError(error)) throw new Error(error.message);
      throw error;
    }
  }

  const draftOnly = body.draft_only === true || body.draftOnly === true;
  const correction = body.correction === true;
  const contentChanged =
    name !== undefined ||
    challenge !== undefined ||
    openingCanvasScene !== undefined ||
    body.tags !== undefined ||
    correction;
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: owner,
    flowId: protocolId,
    bumpContentRevision: !draftOnly && contentChanged,
    name,
    topic: challenge,
    artifacts,
    exactProblemOnCanvas,
    openingCanvasScene,
    generateProblemOnOpen,
    durationMinutes,
    actionCatalog,
    unsysModelSeed,
    commands: commandsFromBody(body),
    enforcedChannels,
    protocolSettingId,
    requireStudyCode:
      body.require_study_code === undefined && body.requireStudyCode === undefined
        ? undefined
        : parseRequireStudyCode(body.require_study_code ?? body.requireStudyCode),
  });
  if (!updated.ok || !updated.flow) {
    throw new Error(updated.ok ? "update_failed" : updated.reason);
  }
  if (!contentChanged && updated.flow.embeddingsProblemId) {
    return presentAgentProtocol(updated.flow);
  }
  const tags = body.tags === undefined ? updated.flow.embeddingsTags : normalizeFlowcfgTags(body.tags);
  const prepared = await prepareAgentProtocol({
    protocol: presentAgentProtocol({ ...updated.flow, embeddingsTags: tags }),
    professorRaw: professorTraceFromBody(body),
    draftOnly,
    correction,
  });
  return presentPreparedProtocol({
    protocolId: updated.flow.id,
    ownerUserId: owner,
    organizationId,
    prepared,
  });
}

async function presentPreparedProtocol(input: {
  protocolId: string;
  ownerUserId: string;
  organizationId: string;
  prepared: PresentedPrepareProblem;
}): Promise<PresentedAgentProtocol> {
  const latest =
    (await getAgentProtocol(undefined, input.protocolId, input.ownerUserId, input.organizationId)) ??
    null;
  const base = latest ?? presentAgentProtocol({
    id: input.protocolId,
    name: "",
    topic: "",
    questions: [],
    actionCatalog: 4,
    publicToken: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    embeddingsProblemId: input.prepared.embeddings_problem_id,
  });
  return {
    ...base,
    embeddings_problem_id: input.prepared.embeddings_problem_id ?? base.embeddings_problem_id,
    embeddings_problem_version: parseProblemVersion(base.embeddings_problem_version),
    reference_source: input.prepared.reference_source,
    prepare_problem: input.prepared,
  };
}

export async function updateAgentFlow(
  auth: AuthContext,
  workspaceId: string | null | undefined,
  flowId: string,
  body: Record<string, unknown>,
  organizationId: string,
): Promise<PresentedAgentProtocol> {
  return updateAgentProtocol(auth, workspaceId, flowId, body, organizationId);
}

export async function deleteAgentProtocol(
  auth: AuthContext,
  protocolId: string,
  organizationId: string,
): Promise<{ deleted: true; activity_id: string; protocol_id: string }> {
  const owner = ownerUserId(auth);
  const existing = await getAgentProtocol(undefined, protocolId, owner, organizationId);
  if (!existing) throw new Error("Protocol not found.");
  const removed = await runVerificationCommand({
    type: "remove",
    ownerUserId: owner,
    flowId: protocolId,
  });
  if (!removed.ok) throw new Error(removed.reason);
  return { deleted: true, activity_id: protocolId, protocol_id: protocolId };
}

export async function deleteAgentFlow(
  auth: AuthContext,
  flowId: string,
  organizationId: string,
): Promise<{ deleted: true; activity_id: string; protocol_id: string }> {
  return deleteAgentProtocol(auth, flowId, organizationId);
}
