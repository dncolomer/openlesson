import { FLOW_EMBEDDING_PATH_TEXT_MODEL_ID } from "@/lib/flow-embedding";
import { pickLtiActivityClassMap } from "@/lib/lti/activity-class-map";
import { withRegionModelCentroids } from "@/lib/regions/region-model-centroids";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import {
  classDriftSeriesFromObservations,
  groupLtiLearnerSessions,
  groupLtiLearnerTimelines,
  presentLtiTeacherRegionDetails,
  shouldAttachRookmereClassIllustration,
  type LtiClassDriftObservation,
} from "@/lib/lti/activity-cohort";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";
import {
  distanceHistogram,
  emptyLtiActivityCohort,
  ltiIdentityMatchesIssuer,
  nearestClusterIdFromDistances,
  presentLtiActivityLearners,
  type LtiActivityCluster,
  type LtiActivityObservation,
  type LtiActivityResultsModel,
  type LtiActivitySessionRow,
} from "@/lib/lti/activity-results";
import { ltiSubjectFromIdentity } from "@/lib/lti/identity";
import { deliveryNoteFromMetadata } from "@/lib/sessions/delivery-status";
import { unsysDistanceFromEmbeddingRaw } from "@/lib/lti/unsys-score";
import { storedServiceDistanceFromUnknown } from "@/lib/readings/service-distance";
import {
  overlayStoredReadingsOnRegion,
  storedReadingsBySessionEmbeddingId,
} from "@/lib/readings/stored-session-readings";
import { storedTaxonomiesFromUnknown } from "@/lib/readings/stored-taxonomies";
import { fetchLtiNrpsMembers } from "@/lib/lti/nrps-fetch";
import { protocolInLaunchOrganization } from "@/lib/lti/resource-link";
import { ltiInstructorResultsPath, ltiLearnerPreviewPath, type LtiLaunchSession } from "@/lib/lti/session";
import { listLtiLaunchesForFlow, organizationMemberIds } from "@/lib/lti/store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import { presentKnowledgeRegionCandidate } from "@/lib/regions/knowledge-region-candidate";
import {
  isRegionSimulationClusterRow,
  presentKnowledgeRegionClusters,
  presentKnowledgeRegionDetails,
  type KnowledgeRegionDetailsRow,
} from "@/lib/regions/knowledge-region-details";
import type { DataStudioEmbeddingRow } from "@/lib/regions/knowledge-region-view";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseProblemCommandsConfig } from "@/lib/extended-commands/parse";
import { commandCohortTable, commandReviewRows } from "@/lib/extended-commands/review";
import { listCommandTracesForSessions } from "@/lib/extended-commands/trace";

const REGION_SELECT =
  "id, owner_user_id, organization_id, name, description, subject_count, subjects, created_at, embedding_model_id, centroid, cosine_threshold, mean_radius, verify_flow_id";

export type LoadLtiActivityResultsResult =
  | { ok: true; model: LtiActivityResultsModel }
  | { ok: false; status: 401 | 403 | 404; message: string };

function text(value: unknown): string {
  return String(value || "").trim();
}

export async function loadLtiActivityResults(input: {
  session: LtiLaunchSession | null;
  token: string;
}): Promise<LoadLtiActivityResultsResult> {
  const session = input.session;
  if (!session) return { ok: false, status: 401, message: "No LTI launch" };
  if (!session.instructor) return { ok: false, status: 403, message: "Instructor launch required" };
  const token = text(input.token);
  if (!token) return { ok: false, status: 404, message: "Protocol not found" };

  const flow = await getVerificationFlowByToken(token);
  if (!flow) return { ok: false, status: 404, message: "Protocol not found" };
  const members = await organizationMemberIds(session.organizationId);
  if (
    !protocolInLaunchOrganization(flow, {
      organizationId: session.organizationId,
      memberIds: members,
    })
  ) {
    return { ok: false, status: 403, message: "Protocol is not in this organization" };
  }

  const ownerUserId = text(flow.ownerUserId);
  const admin = isSupabaseAdminConfigured() ? createAdminClient() : null;
  const { data: sessionRows } = admin
    ? await admin
        .from("sessions")
        .select("id, identity, organization_id, created_at, session_started_at, ended_at, metadata")
        .eq("kind", "verify")
        .eq("verify_flow_id", flow.id)
    : { data: [] as Array<Record<string, unknown>> };

  const launches = await listLtiLaunchesForFlow({
    platformId: session.platformId,
    flowToken: token,
  });
  const instructorIdentities = launches
    .filter((row) => row.instructor)
    .map((row) => row.identity)
    .filter(Boolean);
  const launchIdentities = launches.map((row) => row.identity).filter(Boolean);

  const sessions: LtiActivitySessionRow[] = (sessionRows || []).map((row) => ({
    id: text(row.id),
    identity: text(row.identity),
    organizationId: text(row.organization_id) || null,
    createdAt: text(row.created_at) || null,
    startedAt: text(row.session_started_at) || null,
    endedAt: text(row.ended_at) || null,
  }));

  let parent: KnowledgeRegionDetailsRow | null = null;
  let clusterRows: KnowledgeRegionDetailsRow[] = [];
  if (ownerUserId && admin) {
    const { data: regionRows } = await admin
      .from("knowledge_regions")
      .select(REGION_SELECT)
      .eq("verify_flow_id", flow.id)
      .eq("owner_user_id", ownerUserId);
    const candidates = (await withRegionModelCentroids(regionRows || [])).filter((row) => {
      if (text(row.embedding_model_id) === FLOW_EMBEDDING_PATH_TEXT_MODEL_ID) return false;
      return !isRegionSimulationClusterRow(row);
    });
    const picked = pickLtiActivityClassMap(candidates);
    parent = (picked as KnowledgeRegionDetailsRow | undefined) ?? null;
    if (parent) {
      const { data: siblings } = await admin
        .from("knowledge_regions")
        .select(REGION_SELECT)
        .eq("owner_user_id", ownerUserId);
      clusterRows = (await withRegionModelCentroids(siblings || [])) as KnowledgeRegionDetailsRow[];
    }
  }

  const clusters: LtiActivityCluster[] = parent
    ? presentKnowledgeRegionClusters(parent, clusterRows).map((cluster) => ({
        id: cluster.id,
        strategyName: cluster.strategyName,
        sampleCount: cluster.sampleCount,
      }))
    : [];

  const stored = ownerUserId
    ? await listFlowEmbeddingsForOwner({
        ownerUserId,
        flowKind: productFlowEmbeddingKind(),
        flowId: flow.id,
      })
    : [];

  const observations: LtiActivityObservation[] = [];
  const observationIdentities = [
    ...new Set(
      stored
        .map((row) => text(row.identity))
        .filter((identity) => ltiIdentityMatchesIssuer(identity, session.issuer))
        .concat(launchIdentities, sessions.map((row) => row.identity)),
    ),
  ];
  if (parent) {
    for (const identity of observationIdentities) {
      const payload = presentKnowledgeRegionCandidate({
        knowledgeRegionId: text(parent.id),
        candidateId: identity,
        space: "path",
        parent,
        clusters: clusterRows,
        embeddings: stored,
      });
      for (const observation of payload.observations) {
        if (text(observation.flow_id) && text(observation.flow_id) !== flow.id) continue;
        observations.push({
          id: observation.id,
          identity,
          createdAt: observation.created_at,
          unsysDistance: observation.unsys.distance,
          nearestClusterId:
            observation.nearest_cluster_id ||
            nearestClusterIdFromDistances(observation.cluster_distances),
        });
      }
    }
  } else {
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

  const latestStoredByIdentity = new Map<string, (typeof stored)[number]>();
  for (const row of stored) {
    const identity = text(row.identity);
    if (!identity) continue;
    const previous = latestStoredByIdentity.get(identity);
    if (!previous || String(row.created_at || "") >= String(previous.created_at || "")) {
      latestStoredByIdentity.set(identity, row);
    }
  }

  const storedReadings = await storedReadingsBySessionEmbeddingId(stored.map((row) => row.id));

  const learners = presentLtiActivityLearners({
    issuer: session.issuer,
    organizationId: session.organizationId,
    identities,
    sessions,
    observations,
    clusters,
    instructorIdentities,
    rosterNames,
    rosterEmails,
  }).map((learner) => {
    const embedding = latestStoredByIdentity.get(learner.identity);
    const fromJobs = embedding ? storedReadings.get(embedding.id) : undefined;
    const taxonomies = storedTaxonomiesFromUnknown(embedding);
    return {
      ...learner,
      deliveryNote: deliveryNotes.get(learner.identity) || null,
      distanceResult: fromJobs?.distanceResult ?? storedServiceDistanceFromUnknown(embedding),
      taxonomies: fromJobs?.taxonomies.length ? fromJobs.taxonomies : taxonomies.workDevelops,
      aiUseTaxonomies: fromJobs?.aiUseTaxonomies.length
        ? fromJobs.aiUseTaxonomies
        : taxonomies.aiUse,
    };
  });

  const vectorById = new Map(
    stored.map((row) => [text(row.id), Array.isArray(row.vector) ? row.vector : null] as const),
  );
  const driftObservations: LtiClassDriftObservation[] = observations.map((row) => ({
    identity: row.identity,
    createdAt: row.createdAt,
    unsysDistance: row.unsysDistance,
    vector: vectorById.get(row.id) ?? null,
  }));
  const drift = classDriftSeriesFromObservations({
    learners,
    observations: driftObservations,
  });
  let classDrift = drift.series;
  let classDriftSource: "observed" | "demo-illustration" | null = classDrift ? "observed" : null;
  if (
    !classDrift &&
    shouldAttachRookmereClassIllustration({
      organizationId: session.organizationId,
      flowToken: token,
      learnerCount: learners.length,
    })
  ) {
    classDrift = ROOKMERE_CLASS_DRIFT_SERIES;
    classDriftSource = "demo-illustration";
  }

  let details = null;
  if (parent) {
    const embeddings: DataStudioEmbeddingRow[] = stored.map((item) => ({
      id: item.id,
      owner_user_id: item.owner_user_id,
      flow_kind: item.flow_kind,
      flow_id: item.flow_id,
      run_id: item.run_id,
      identity: item.identity,
      vector: item.vector,
      raw: item.raw,
      embedding_model_id: item.embedding_model_id,
      created_at: item.created_at,
      source: item.source,
      link_label: item.link_label,
    }));
    const presented = presentKnowledgeRegionDetails({
      parent,
      clusters: clusterRows,
      embeddings,
    });
    if (presented) {
      details = presentLtiTeacherRegionDetails({
        details: overlayStoredReadingsOnRegion(presented, storedReadings),
        regionPath: ltiInstructorResultsPath(token),
        issuer: session.issuer,
        organizationId: session.organizationId,
        instructorIdentities,
        learners,
        classDrift,
      });
    }
  }

  const learnerIds = learners.map((row) => row.identity);
  const commandConfig = parseProblemCommandsConfig(flow.commands, { strict: false });
  const commandInvocations = commandReviewRows(
    listCommandTracesForSessions(sessionRows || []),
    commandConfig,
  );

  return {
    ok: true,
    model: {
      protocolName: flow.name || "Verify your learning",
      previewHref: ltiLearnerPreviewPath(token),
      publicToken: token,
      learners,
      clusters,
      histogram: distanceHistogram(learners.map((row) => row.latestDistance)),
      cohort: {
        ...emptyLtiActivityCohort(),
        learnerCount: learners.length,
        dataState: drift.dataState,
        classDrift,
        classDriftSource,
        details,
      },
      learnerSessions: groupLtiLearnerSessions(sessions, learnerIds),
      learnerTimelines: groupLtiLearnerTimelines(observations, learnerIds),
      commandInvocations,
      commandCohort: commandCohortTable(commandInvocations),
    },
  };
}
