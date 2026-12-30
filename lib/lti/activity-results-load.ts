import { listFlowEmbeddingsForOwner, type StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import {
  groupLtiLearnerSessions,
  groupLtiLearnerTimelines,
} from "@/lib/lti/activity-cohort";
import {
  distanceHistogram,
  emptyLtiActivityCohort,
  ltiIdentityMatchesIssuer,
  presentLtiActivityLearners,
  type LtiActivityLearnerRow,
  type LtiActivityObservation,
  type LtiActivityPersonResultsModel,
  type LtiActivityResultsModel,
  type LtiActivitySessionRow,
} from "@/lib/lti/activity-results";
import { ltiSubjectFromIdentity } from "@/lib/lti/identity";
import { deliveryNoteFromMetadata } from "@/lib/sessions/delivery-status";
import { unsysDistanceFromEmbeddingRaw } from "@/lib/lti/unsys-score";
import { storedServiceDistanceFromUnknown } from "@/lib/readings/service-distance";
import { storedReadingsBySessionEmbeddingId } from "@/lib/readings/stored-session-readings";
import { storedTaxonomiesFromUnknown } from "@/lib/readings/stored-taxonomies";
import { presentPersonReadings } from "@/lib/readings/three-readings";
import { resolveSkillsModel } from "@/lib/readings/skills-model";
import type { SkillsInput } from "@/lib/readings/v4-axes";
import { fetchLtiNrpsMembers } from "@/lib/lti/nrps-fetch";
import { protocolInLaunchOrganization } from "@/lib/lti/resource-link";
import { authorizeHostedResults } from "@/lib/lti/hosted-results-auth";
import {
  hostedResultsGroupPath,
  ltiLearnerPreviewPath,
  type HostedResultsDoor,
  type LtiLaunchSession,
} from "@/lib/lti/session";
import { presentHostedOrgActivities } from "@/lib/lti/hosted-results-activities";
import { sessionCanAuthorActivities } from "@/lib/activity-editor/author-session";
import { listLtiLaunchesForFlow, organizationMemberIds } from "@/lib/lti/store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import {
  getVerificationFlowByToken,
  listVerificationFlowsForDashboard,
  listVerificationFlowsForOwnerUserId,
} from "@/lib/protocols/verification-flow-repository";
import { isSimulatedEmbedding } from "@/lib/regions/region-simulation";
import { externalUserIdFromStoredIdentity } from "@/lib/signed-launch/person-identity";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseProblemCommandsConfig } from "@/lib/extended-commands/parse";
import { commandCohortTable, commandReviewRows } from "@/lib/extended-commands/review";
import { listCommandTracesForSessions } from "@/lib/extended-commands/trace";
import { parseProblemVersion, parseSessionProblemPin } from "@/lib/problems/session-pin";
import { listFlowcfgProblemVersions } from "@/lib/flowcfg-embeddings-api";
import { resolveOrgEmbeddingsApiKey } from "@/lib/embeddings/org-keys";

export type LoadLtiActivityResultsResult =
  | { ok: true; model: LtiActivityResultsModel }
  | { ok: false; status: 401 | 403 | 404; message: string };

export type LoadLtiActivityPersonResultsResult =
  | { ok: true; model: LtiActivityPersonResultsModel }
  | { ok: false; status: 401 | 403 | 404; message: string };

function text(value: unknown): string {
  return String(value || "").trim();
}

function simulatedLearnersFromStored(input: {
  stored: readonly StoredFlowEmbedding[];
  storedReadings: Awaited<ReturnType<typeof storedReadingsBySessionEmbeddingId>>;
  seen: Set<string>;
}): LtiActivityLearnerRow[] {
  const latest = new Map<string, StoredFlowEmbedding>();
  for (const row of input.stored) {
    if (!isSimulatedEmbedding(row)) continue;
    const identity = text(row.identity);
    if (!identity || input.seen.has(identity)) continue;
    const previous = latest.get(identity);
    if (!previous || String(row.created_at || "") >= String(previous.created_at || "")) {
      latest.set(identity, row);
    }
  }
  const rows: LtiActivityLearnerRow[] = [];
  for (const [identity, embedding] of latest) {
    const fromJobs = input.storedReadings.get(embedding.id);
    const taxonomies = storedTaxonomiesFromUnknown(embedding);
    rows.push({
      identity,
      lmsUserId: identity,
      displayName: identity,
      sessionCount: 1,
      latestDistance: unsysDistanceFromEmbeddingRaw(embedding.raw),
      averageDistance: unsysDistanceFromEmbeddingRaw(embedding.raw),
      nearestClusterId: null,
      nearestClusterName: null,
      lastActivityAt: embedding.created_at || null,
      origin: "simulated",
      distanceResult: fromJobs?.distanceResult ?? storedServiceDistanceFromUnknown(embedding),
      taxonomies: fromJobs?.taxonomies.length ? fromJobs.taxonomies : taxonomies.workDevelops,
      aiUseTaxonomies: fromJobs?.aiUseTaxonomies.length
        ? fromJobs.aiUseTaxonomies
        : taxonomies.aiUse,
      mentalModelMaturity: fromJobs?.mentalModelMaturity ?? null,
      skillsInput: fromJobs?.skillsInput ?? null,
      referenceProximity: fromJobs?.referenceProximity ?? null,
    });
  }
  rows.sort((a, b) => a.displayName.localeCompare(b.displayName));
  return rows;
}

function matchesPerson(
  identity: string,
  wanted: string,
  session: LtiLaunchSession,
): boolean {
  const stored = text(identity);
  if (!stored || !wanted) return false;
  if (externalUserIdFromStoredIdentity(stored, session.organizationId) === wanted) return true;
  if (ltiSubjectFromIdentity(stored, session.issuer) === wanted) return true;
  return stored === wanted;
}

function resultsVersionQuery(value: string | null | undefined): number | "all" | null {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "all") return "all";
  return parseProblemVersion(raw);
}

async function loadHostedActivityContext(input: {
  session: LtiLaunchSession | null;
  token: string;
  door: HostedResultsDoor;
  version?: string | null;
}) {
  const blocked = authorizeHostedResults(input.session, input.door);
  if (blocked) return blocked;
  const session = input.session!;
  const token = text(input.token);
  if (!token) return { ok: false as const, status: 404 as const, message: "Protocol not found" };

  const flow = await getVerificationFlowByToken(token);
  if (!flow) return { ok: false as const, status: 404 as const, message: "Protocol not found" };
  const members = await organizationMemberIds(session.organizationId);
  if (
    !protocolInLaunchOrganization(flow, {
      organizationId: session.organizationId,
      memberIds: members,
    })
  ) {
    return { ok: false as const, status: 403 as const, message: "Protocol is not in this organization" };
  }

  const ownerUserId = text(flow.ownerUserId);
  const admin = isSupabaseAdminConfigured() ? createAdminClient() : null;
  const { data: sessionRows } = admin
    ? await admin
        .from("sessions")
        .select(
          "id, identity, organization_id, created_at, session_started_at, ended_at, metadata, result, guest_link, embeddings_problem_id, embeddings_problem_version",
        )
        .eq("kind", "verify")
        .eq("verify_flow_id", flow.id)
    : { data: [] as Array<Record<string, unknown>> };

  const latestVersion = parseProblemVersion(flow.embeddingsProblemVersion);
  const requested = resultsVersionQuery(input.version);
  const selectedVersion: number | "all" = requested === "all" ? "all" : requested ?? latestVersion ?? "all";
  const sessionVersion = (row: Record<string, unknown>): number | null => {
    const pin = parseSessionProblemPin(row) || parseSessionProblemPin(row.metadata) || parseSessionProblemPin(row.result) || parseSessionProblemPin(row.guest_link);
    return pin?.embeddingsProblemVersion ?? latestVersion;
  };
  const visibleSessionIds = new Set(
    (sessionRows || [])
      .filter((row) => selectedVersion === "all" || sessionVersion(row as Record<string, unknown>) === selectedVersion)
      .map((row) => text((row as Record<string, unknown>).id))
      .filter(Boolean),
  );

  const launches = await listLtiLaunchesForFlow({
    platformId: session.platformId,
    flowToken: token,
  });
  const instructorIdentities = launches
    .filter((row) => row.instructor)
    .map((row) => row.identity)
    .filter(Boolean);
  const launchIdentities = launches.map((row) => row.identity).filter(Boolean);

  const sessions: LtiActivitySessionRow[] = (sessionRows || [])
    .filter((row) => selectedVersion === "all" || visibleSessionIds.has(text(row.id)))
    .map((row) => ({
    id: text(row.id),
    identity: text(row.identity),
    organizationId: text(row.organization_id) || null,
    createdAt: text(row.created_at) || null,
    startedAt: text(row.session_started_at) || null,
    endedAt: text(row.ended_at) || null,
  }));

  const storedAll = ownerUserId
    ? await listFlowEmbeddingsForOwner({
        ownerUserId,
        flowKind: productFlowEmbeddingKind(),
        flowId: flow.id,
      })
    : [];
  const stored =
    selectedVersion === "all"
      ? storedAll
      : storedAll.filter((row) => !row.run_id || visibleSessionIds.has(text(row.run_id)));

  const observations: LtiActivityObservation[] = [];
  for (const embedding of stored) {
    const identity = text(embedding.identity);
    if (!ltiIdentityMatchesIssuer(identity, session.issuer)) continue;
    observations.push({
      id: embedding.id,
      identity,
      createdAt: embedding.created_at,
      unsysDistance: unsysDistanceFromEmbeddingRaw(embedding.raw),
      nearestClusterId: null,
    });
  }

  const identities = [...new Set([...launchIdentities, ...sessions.map((row) => row.identity)])];
  const rosterNames: Record<string, string> = {};
  const rosterEmails: Record<string, string> = {};
  const display = text(session.displayName);
  const email = text(session.email);
  if (display) rosterNames[session.identity] = display;
  if (email) rosterEmails[session.identity] = email;
  try {
    const membersRoster = await fetchLtiNrpsMembers(session);
    for (const identity of identities) {
      const sub = ltiSubjectFromIdentity(identity, session.issuer);
      const match = membersRoster.find((row) => row.userId === sub);
      if (match?.name) rosterNames[identity] = match.name;
      if (match?.email) rosterEmails[identity] = match.email;
    }
  } catch {
    /* roster is optional */
  }

  const deliveryNotes = new Map<string, string>();
  for (const row of sessionRows || []) {
    const note = deliveryNoteFromMetadata(row.metadata);
    const identity = text(row.identity);
    if (note && identity && !deliveryNotes.has(identity)) deliveryNotes.set(identity, note);
  }

  const latestStoredByIdentity = new Map<string, StoredFlowEmbedding>();
  for (const row of stored) {
    const identity = text(row.identity);
    if (!identity) continue;
    const previous = latestStoredByIdentity.get(identity);
    if (!previous || String(row.created_at || "") >= String(previous.created_at || "")) {
      latestStoredByIdentity.set(identity, row);
    }
  }

  const storedReadings = await storedReadingsBySessionEmbeddingId(stored.map((row) => row.id));

  const learners: LtiActivityLearnerRow[] = presentLtiActivityLearners({
    issuer: session.issuer,
    organizationId: session.organizationId,
    identities,
    sessions,
    observations,
    clusters: [],
    instructorIdentities,
    rosterNames,
    rosterEmails,
  }).map((learner) => {
    const embedding = latestStoredByIdentity.get(learner.identity);
    const fromJobs = embedding ? storedReadings.get(embedding.id) : undefined;
    const taxonomies = storedTaxonomiesFromUnknown(embedding);
    return {
      ...learner,
      origin: "human" as const,
      deliveryNote: deliveryNotes.get(learner.identity) || null,
      distanceResult: fromJobs?.distanceResult ?? storedServiceDistanceFromUnknown(embedding),
      taxonomies: fromJobs?.taxonomies.length ? fromJobs.taxonomies : taxonomies.workDevelops,
      aiUseTaxonomies: fromJobs?.aiUseTaxonomies.length
        ? fromJobs.aiUseTaxonomies
        : taxonomies.aiUse,
      mentalModelMaturity: fromJobs?.mentalModelMaturity ?? null,
      skillsInput: fromJobs?.skillsInput ?? null,
      referenceProximity: fromJobs?.referenceProximity ?? null,
    };
  });
  learners.push(
    ...simulatedLearnersFromStored({
      stored,
      storedReadings,
      seen: new Set(learners.map((row) => row.identity)),
    }),
  );

  const skillsInputsByIdentity = new Map<string, SkillsInput[]>();
  const embeddingCountByIdentity = new Map<string, number>();
  for (const embedding of stored) {
    const identity = text(embedding.identity);
    if (!identity) continue;
    embeddingCountByIdentity.set(identity, (embeddingCountByIdentity.get(identity) ?? 0) + 1);
    const fromJobs = storedReadings.get(embedding.id);
    const skillsInput = fromJobs?.skillsInput;
    if (!skillsInput) continue;
    const list = skillsInputsByIdentity.get(identity) ?? [];
    list.push(skillsInput);
    skillsInputsByIdentity.set(identity, list);
  }
  const skillsModels = await Promise.all(
    learners.map((learner) =>
      resolveSkillsModel({
        sessionCount: Math.max(
          learner.sessionCount,
          embeddingCountByIdentity.get(learner.identity) ?? 0,
        ),
        probabilities: skillsInputsByIdentity.get(learner.identity),
      }),
    ),
  );
  for (let i = 0; i < learners.length; i += 1) {
    learners[i] = { ...learners[i]!, skillsModel: skillsModels[i] };
  }

  const commandConfig = parseProblemCommandsConfig(flow.commands, { strict: false });
  const visibleRows = (sessionRows || []).filter(
    (row) => selectedVersion === "all" || visibleSessionIds.has(text(row.id)),
  );
  const commandInvocations = commandReviewRows(
    listCommandTracesForSessions(visibleRows),
    commandConfig,
  );
  const pinVersions = (sessionRows || [])
    .map((row) => sessionVersion(row as Record<string, unknown>))
    .filter((value): value is number => value != null);
  let hostVersions: number[] = [];
  const problemId = text(flow.embeddingsProblemId);
  if (problemId) {
    try {
      const apiKey = await resolveOrgEmbeddingsApiKey(flow.organizationId);
      hostVersions = (await listFlowcfgProblemVersions(problemId, { apiKey: apiKey || undefined })).map(
        (row) => row.version,
      );
    } catch {
      hostVersions = [];
    }
  }
  const problemVersions = [...new Set([...hostVersions, ...pinVersions, ...(latestVersion ? [latestVersion] : [])])].sort(
    (a, b) => b - a,
  );

  return {
    ok: true as const,
    session,
    token,
    flow,
    members,
    stored,
    storedReadings,
    sessions,
    observations,
    learners,
    commandInvocations,
    problemVersions,
    selectedVersion,
    latestVersion,
  };
}

async function orgActivitiesForLoaded(loaded: {
  session: LtiLaunchSession;
  token: string;
  door: HostedResultsDoor;
  flow: {
    name?: string | null;
    ownerUserId?: string | null;
  };
  members: readonly string[];
}) {
  if (loaded.door !== "signed") return [];
  const ownerUserId = text(loaded.flow.ownerUserId);
  const [byOrg, byOwner] = await Promise.all([
    listVerificationFlowsForDashboard({
      ownerUserId,
      organizationId: loaded.session.organizationId,
    }),
    ownerUserId ? listVerificationFlowsForOwnerUserId(ownerUserId) : Promise.resolve([]),
  ]);
  return presentHostedOrgActivities({
    door: loaded.door,
    current: {
      token: loaded.token,
      name: loaded.flow.name || "Group activity",
    },
    flows: [...byOrg, ...byOwner],
    organizationId: loaded.session.organizationId,
    memberIds: loaded.members,
  });
}

export async function loadLtiActivityResults(input: {
  session: LtiLaunchSession | null;
  token: string;
  door?: HostedResultsDoor;
  version?: string | null;
}): Promise<LoadLtiActivityResultsResult> {
  const door = input.door ?? "lti";
  const loaded = await loadHostedActivityContext({ ...input, door });
  if (!loaded.ok) return loaded;
  const learnerIds = loaded.learners.map((row) => row.identity);
  const orgActivities = await orgActivitiesForLoaded({ ...loaded, door });
  return {
    ok: true,
    model: {
      protocolName: loaded.flow.name || "Group activity",
      previewHref: ltiLearnerPreviewPath(loaded.token),
      publicToken: loaded.token,
      activityId: loaded.flow.id,
      canEdit: sessionCanAuthorActivities(loaded.session),
      resultsBasePath: hostedResultsGroupPath(loaded.token, door),
      door,
      orgActivities,
      learners: loaded.learners,
      clusters: [],
      histogram: distanceHistogram(loaded.learners.map((row) => row.latestDistance)),
      cohort: {
        ...emptyLtiActivityCohort(),
        learnerCount: loaded.learners.length,
        dataState: loaded.learners.length > 0 ? "ready" : "empty",
        details: null,
      },
      learnerSessions: groupLtiLearnerSessions(loaded.sessions, learnerIds),
      learnerTimelines: groupLtiLearnerTimelines(loaded.observations, learnerIds),
      commandInvocations: loaded.commandInvocations,
      commandCohort: commandCohortTable(loaded.commandInvocations),
      problemVersions: loaded.problemVersions,
      selectedVersion: loaded.selectedVersion,
      latestVersion: loaded.latestVersion,
    },
  };
}

export async function loadLtiActivityPersonResults(input: {
  session: LtiLaunchSession | null;
  token: string;
  externalUserId: string;
  door: HostedResultsDoor;
  version?: string | null;
}): Promise<LoadLtiActivityPersonResultsResult> {
  const loaded = await loadHostedActivityContext(input);
  if (!loaded.ok) return loaded;
  const wanted = text(decodeURIComponent(input.externalUserId));
  if (!wanted) return { ok: false, status: 404, message: "Person not found" };

  const personEmbeddings = loaded.stored
    .filter((row) => matchesPerson(text(row.identity), wanted, loaded.session))
    .slice()
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const learner = loaded.learners.find(
    (row) =>
      row.lmsUserId === wanted ||
      matchesPerson(row.identity, wanted, loaded.session),
  );
  if (!personEmbeddings.length && !learner) {
    return { ok: false, status: 404, message: "Person not found" };
  }

  const identity = text(learner?.identity || personEmbeddings[0]?.identity);
  const displayName = learner?.displayName || identity || wanted;
  const runs = personEmbeddings.map((row) => {
    const fromJobs = loaded.storedReadings.get(row.id);
    const taxonomies = storedTaxonomiesFromUnknown(row);
    const origin: "human" | "simulated" = isSimulatedEmbedding(row) ? "simulated" : "human";
    return {
      runId: row.run_id,
      embeddingId: row.id,
      createdAt: row.created_at,
      origin,
      person: presentPersonReadings({
        id: row.id,
        displayName,
        origin,
        lastActivityAt: row.created_at,
        sessionCount: 1,
        stored: row,
        distanceResult: fromJobs?.distanceResult ?? storedServiceDistanceFromUnknown(row),
        taxonomies: fromJobs?.taxonomies.length ? fromJobs.taxonomies : taxonomies.workDevelops,
        aiUseTaxonomies: fromJobs?.aiUseTaxonomies.length
          ? fromJobs.aiUseTaxonomies
          : taxonomies.aiUse,
        mentalModelMaturity: fromJobs?.mentalModelMaturity ?? null,
        skillsInput: fromJobs?.skillsInput ?? null,
        referenceProximity: fromJobs?.referenceProximity ?? null,
      }),
    };
  });

  const orgActivities = await orgActivitiesForLoaded({ ...loaded, door: input.door });
  return {
    ok: true,
    model: {
      protocolName: loaded.flow.name || "Group activity",
      previewHref: ltiLearnerPreviewPath(loaded.token),
      publicToken: loaded.token,
      resultsBasePath: hostedResultsGroupPath(loaded.token, input.door),
      door: input.door,
      orgActivities,
      externalUserId: wanted,
      identity,
      displayName,
      people: loaded.learners
        .map((row) => ({
          id: text(row.lmsUserId || row.identity),
          displayName: row.displayName,
        }))
        .filter((row) => row.id),
      runs,
      problemVersions: loaded.problemVersions,
      selectedVersion: loaded.selectedVersion,
      latestVersion: loaded.latestVersion,
      skillsModel:
        learner?.skillsModel ??
        (await resolveSkillsModel({
          sessionCount: runs.length,
          probabilities: runs
            .map((run) => run.person.skillsInput)
            .filter((row): row is NonNullable<typeof row> => Boolean(row)),
        })),
    },
  };
}
