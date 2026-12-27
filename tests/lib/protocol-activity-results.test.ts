import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  persistCompletedFlowEmbedding,
  resetFlowEmbeddingStore,
  type StoredFlowEmbedding,
} from "@/lib/flow-embedding-store";
import { getAgentProtocolClassReadings } from "@/lib/pow-api/agent-protocol-journey";
import {
  getAgentProtocolPerson,
  listAgentProtocolPeople,
  listAgentProtocolSimulation,
  presentProtocolActivityRuns,
} from "@/lib/pow-api/agent-protocol-results";
import { signedLaunchCompletedWebhookPayload } from "@/lib/signed-launch/result";
import { pullSignedLaunchResult } from "@/lib/signed-launch/pull";
import { signedLaunchParticipantIdentity } from "@/lib/signed-launch/person-identity";
import { signedLaunchSessionFromClaims } from "@/lib/signed-launch/session";
import { signSignedLaunchToken } from "@/lib/signed-launch/token";
import { resetSignedLaunchConsumeStore } from "@/lib/signed-launch/consume-store";

const ORG = "00000000-0000-0000-0000-000000000000";
const FLOW = "11111111-1111-1111-1111-111111111111";

vi.mock("@/lib/readings/stored-session-readings", () => ({
  storedReadingsBySessionEmbeddingId: vi.fn(async (ids: string[]) => {
    const map = new Map();
    for (const id of ids) {
      map.set(id, {
        distanceResult: {
          problem_id: "limits",
          model: "flowcfg-v2.2-learned-d96",
          model_version: null,
          distances: [
            {
              reference_id: "ref-professor",
              reference_source: "professor",
              distance: 0.42,
              cosine_similarity: 0.58,
              l2_distance: 0.92,
            },
          ],
          average: { distance: 0.42, cosine_similarity: 0.58, l2_distance: 0.92 },
          uncertainty_tree: {
            distance: 0.61,
            excess: 1.22,
            steps: 2,
            sequence: ["root", "leaf"],
            cheapest_step_frac: 0.7,
            unique_frac: 1,
          },
        },
        taxonomies: [
          {
            id: "solo",
            types: [{ id: "relational", score: 0.9, confidence: 0.8, uncertain: false }],
          },
        ],
        aiUseTaxonomies: [
          {
            id: "content",
            types: [{ id: "operate", score: 0.7, confidence: 0.8, uncertain: false }],
          },
        ],
        mentalModelMaturity: {
          value: 0.75,
          value_band: "coherent",
          confidence: 0.8,
          inconclusive: false,
          definition: "Unified coherent model",
        },
        skillsInput: {
          solo: [0, 0, 0, 0.9, 0],
          bloom: [0, 0, 0, 0, 0, 0],
          dok: [0, 0, 0, 0],
          dreyfus: [0, 0, 0, 0, 0],
        },
        referenceProximity: { cosine_similarity: 0.58, distance: 0.42 },
      });
    }
    return map;
  }),
}));

vi.mock("@/lib/pow-api/agent-flow-management", () => ({
  getAgentProtocol: vi.fn(async (_w: unknown, id: string, _owner: unknown, org: string) => {
    if (id === "missing") return null;
    if (org && org !== ORG) return null;
    return {
      id: FLOW,
      public_token: "pub-token",
      owner_user_id: "owner-1",
      organization_id: ORG,
    };
  }),
}));

describe("activity result reads", () => {
  beforeEach(() => {
    resetFlowEmbeddingStore("memory");
    resetSignedLaunchConsumeStore();
  });

  it("keeps activity.completed to identifiers only", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: ORG,
      role: "user",
      externalUserId: "cand_9",
      displayName: "Jordan",
      externalContextId: "job_88",
      activityId: FLOW,
    });
    const session = signedLaunchSessionFromClaims(minted.claims, { flowToken: "pub-token" });
    const payload = signedLaunchCompletedWebhookPayload({
      stored: {
        id: "emb-1",
        flow_kind: "verify",
        flow_id: FLOW,
        run_id: "run-1",
        identity: session.identity,
        source: "runner",
        embedding_model_id: "flowcfg-v1-d96",
        dim: 96,
        vector: [],
        channel_vectors: { path: [] },
        raw: { projectedPolicy: { distance: 18 } },
        created_at: "2026-12-17T00:00:00.000Z",
      } as unknown as StoredFlowEmbedding,
      session,
    });
    expect(payload).toEqual({
      activity_id: FLOW,
      public_token: "pub-token",
      external_context_id: "job_88",
      external_user_id: "cand_9",
      identity: session.identity,
    });
    expect(payload).not.toHaveProperty("path_alignment");
    expect(payload).not.toHaveProperty("feedback_text");
    expect(payload).not.toHaveProperty("display_name");
  });

  it("returns every human run for one external_user_id", async () => {
    const identity = signedLaunchParticipantIdentity(ORG, "cand_9");
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-old",
      identity,
      source: "runner",
      raw: { flowKind: "verify", projectedPolicy: { distance: 40 } },
    });
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-new",
      identity,
      source: "runner",
      raw: { flowKind: "verify", projectedPolicy: { distance: 10 } },
    });
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-sim",
      identity: "Simulated · agent",
      source: "simulated",
      raw: { flowKind: "verify", projectedPolicy: { distance: 5 } },
    });

    const pulled = await pullSignedLaunchResult({
      organizationId: ORG,
      query: { activity_id: FLOW, external_user_id: "cand_9" },
    });
    expect(pulled.ok).toBe(true);
    if (!pulled.ok) return;
    expect(pulled.runs).toHaveLength(2);
    expect(pulled.runs.map((row) => row.run_id)).toEqual(["run-new", "run-old"]);
    expect(pulled.result.created_at).toBe(pulled.runs[0]?.created_at);
    expect(pulled.result).toHaveProperty("path_alignment");
    expect(pulled.runs[0]).toMatchObject({
      external_user_id: "cand_9",
      origin: "human",
    });
  });

  it("lists external user ids and simulation samples on the activity", async () => {
    const identity = signedLaunchParticipantIdentity(ORG, "cand_9");
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-a",
      identity,
      source: "runner",
    });
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-b",
      identity,
      source: "runner",
    });
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-sim",
      identity: "Simulated · agent",
      source: "simulated",
    });

    const people = await listAgentProtocolPeople({
      organizationId: ORG,
      protocolId: FLOW,
      ownerUserId: "owner-1",
    });
    expect(people.ok).toBe(true);
    if (!people.ok) return;
    expect(people.body.external_user_ids).toEqual(["cand_9"]);
    expect(people.body.people[0]?.run_count).toBe(2);

    const simulation = await listAgentProtocolSimulation({
      organizationId: ORG,
      protocolId: FLOW,
      ownerUserId: "owner-1",
    });
    expect(simulation.ok).toBe(true);
    if (!simulation.ok) return;
    expect(simulation.body.sample_count).toBe(1);
    expect(simulation.body.samples[0]).toMatchObject({
      origin: "simulated",
      point_kind: "simulated",
      run_id: "run-sim",
    });

    const none = presentProtocolActivityRuns({
      embeddings: [],
      protocolId: FLOW,
      publicToken: "pub-token",
      organizationId: ORG,
      externalUserId: "nobody",
    });
    expect(none).toEqual([]);
  });

  it("returns group readings plus per-person stored readings", async () => {
    const identity = signedLaunchParticipantIdentity(ORG, "cand_9");
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-a",
      identity,
      source: "runner",
    });
    const readings = await getAgentProtocolClassReadings({
      protocol: { id: FLOW, organization_id: ORG },
      ownerUserId: "owner-1",
      organizationId: ORG,
    });
    expect(readings.activity_id).toBe(FLOW);
    expect(readings.readings.reference.name).toBe("Reference");
    expect(readings.people).toHaveLength(1);
    expect(readings.people[0]?.external_user_id).toBe("cand_9");
    expect(readings.people[0]?.run_count).toBe(1);
    expect(readings.people[0]?.readings.reference.value).toBe(0.42);
    expect(readings.people[0]?.readings.skills.name).toBe("Skills");
    expect(readings.people[0]?.readings.ai_use.name).toBe("AI use");
    expect(readings.people[0]?.readings.reference_proximity.cosine_similarity).toBe(0.58);
    expect(readings.people[0]?.readings.skills_model.status).toBe("insufficient_sessions");
    expect(readings.readings.mental_model_maturity.name).toBe("Mental Model Maturity");
    expect(readings.readings.skills_model.name).toBe("Skills Model");
  });

  it("returns every run for one person with stored Reference, Skills, and AI use", async () => {
    const identity = signedLaunchParticipantIdentity(ORG, "cand_9");
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-old",
      identity,
      source: "runner",
    });
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-new",
      identity,
      source: "runner",
    });
    const person = await getAgentProtocolPerson({
      organizationId: ORG,
      protocolId: FLOW,
      externalUserId: "cand_9",
      ownerUserId: "owner-1",
    });
    expect(person.ok).toBe(true);
    if (!person.ok) return;
    expect(person.body.runs).toHaveLength(2);
    expect(person.body.runs.map((row) => row.run_id)).toEqual(["run-new", "run-old"]);
    expect(person.body.runs[0]?.readings.reference.value).toBe(0.42);
    expect(person.body.runs[0]?.readings.skills.families.some((row) => row.id === "solo")).toBe(
      true,
    );
    expect(person.body.runs[0]?.readings.ai_use.families.some((row) => row.id === "content")).toBe(
      true,
    );
  });

  it("attaches stored readings to simulation samples", async () => {
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-sim",
      identity: "Simulated · agent",
      source: "simulated",
    });
    const simulation = await listAgentProtocolSimulation({
      organizationId: ORG,
      protocolId: FLOW,
      ownerUserId: "owner-1",
    });
    expect(simulation.ok).toBe(true);
    if (!simulation.ok) return;
    expect(simulation.body.samples[0]?.readings.reference.value).toBe(0.42);
    expect(simulation.body.samples[0]?.readings.skills.name).toBe("Skills");
  });
});
