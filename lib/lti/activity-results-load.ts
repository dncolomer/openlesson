import { FLOW_EMBEDDING_PATH_TEXT_MODEL_ID } from "@/lib/flow-embedding";
import { withRegionModelCentroids } from "@/lib/regions/region-model-centroids";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import {
  distanceHistogram,
  ltiIdentityMatchesIssuer,
  nearestClusterIdFromDistances,
  presentLtiActivityLearners,
  type LtiActivityCluster,
  type LtiActivityObservation,
  type LtiActivityResultsModel,
  type LtiActivitySessionRow,
} from "@/lib/lti/activity-results";
import { ltiSubjectFromIdentity } from "@/lib/lti/identity";
import { unsysDistanceFromEmbeddingRaw } from "@/lib/lti/unsys-score";
import { fetchLtiNrpsMembers } from "@/lib/lti/nrps-fetch";
import { protocolInLaunchOrganization } from "@/lib/lti/resource-link";
import { ltiLearnerPreviewPath, type LtiLaunchSession } from "@/lib/lti/session";
import { listLtiLaunchesForFlow, organizationMemberIds } from "@/lib/lti/store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import { presentKnowledgeRegionCandidate } from "@/lib/regions/knowledge-region-candidate";
import {
  isRegionSimulationClusterRow,
  presentKnowledgeRegionClusters,
  type KnowledgeRegionDetailsRow,
} from "@/lib/regions/knowledge-region-details";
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
    parent = (candidates[0] as KnowledgeRegionDetailsRow | undefined) ?? null;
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
  });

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
      learners,
      clusters,
      histogram: distanceHistogram(learners.map((row) => row.latestDistance)),
      commandInvocations,
      commandCohort: commandCohortTable(commandInvocations),
    },
  };
}
