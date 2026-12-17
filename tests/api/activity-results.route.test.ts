import { mkdirSync, writeFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { persistCompletedFlowEmbedding, resetFlowEmbeddingStore } from "@/lib/flow-embedding-store";
import { signedLaunchParticipantIdentity } from "@/lib/signed-launch/person-identity";
import { GET as getReadings } from "@/app/api/v3/activities/[activityId]/readings/route";
import { GET as getPeople } from "@/app/api/v3/activities/[activityId]/people/route";
import { GET as getPerson } from "@/app/api/v3/activities/[activityId]/people/[externalUserId]/route";
import { GET as getSimulation } from "@/app/api/v3/activities/[activityId]/simulation/route";

const ORG = "00000000-0000-0000-0000-000000000000";
const FLOW = "11111111-1111-1111-1111-111111111111";

const authenticateRequest = vi.fn();
const requireAgentRequestOrganization = vi.fn();

vi.mock("@/lib/pow-api/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/pow-api/auth")>("@/lib/pow-api/auth");
  return {
    ...actual,
    authenticateRequest: (...args: unknown[]) => authenticateRequest(...args),
  };
});

vi.mock("@/lib/organization/request-organization", async () => {
  const actual = await vi.importActual<
    typeof import("@/lib/organization/request-organization")
  >("@/lib/organization/request-organization");
  return {
    ...actual,
    requireAgentRequestOrganization: (...args: unknown[]) =>
      requireAgentRequestOrganization(...args),
  };
});

vi.mock("@/lib/pow-api/agent-flow-management", () => ({
  getAgentProtocol: vi.fn(async (_w: unknown, id: string, _owner: unknown, org: string) => {
    if (org && org !== ORG) return null;
    return {
      id: FLOW,
      public_token: "pub-token",
      owner_user_id: "owner-1",
      organization_id: ORG,
    };
  }),
}));

vi.mock("@/lib/readings/stored-session-readings", () => ({
  storedReadingsBySessionEmbeddingId: vi.fn(async (ids: string[]) => {
    const map = new Map();
    for (const id of ids) {
      map.set(id, {
        distanceResult: {
          problem_id: "limits",
          model: "m",
          model_version: null,
          distances: [
            {
              reference_id: "ref-professor",
              reference_source: "professor",
              distance: 0.42,
              cosine_similarity: 0.5,
              l2_distance: 0.9,
            },
          ],
          average: { distance: 0.42, cosine_similarity: 0.5, l2_distance: 0.9 },
          uncertainty_tree: null,
        },
        taxonomies: [],
        aiUseTaxonomies: [],
      });
    }
    return map;
  }),
}));

function authed() {
  authenticateRequest.mockResolvedValue({
    auth: { user_id: "owner-1", key_organization_id: ORG, scopes: ["protocols:read"] },
  });
  requireAgentRequestOrganization.mockResolvedValue({ ok: true, organizationId: ORG });
}

describe("activity result HTTP reads", () => {
  beforeEach(() => {
    resetFlowEmbeddingStore("memory");
    authenticateRequest.mockReset();
    requireAgentRequestOrganization.mockReset();
  });

  it("requires an API key", async () => {
    authenticateRequest.mockResolvedValue(
      NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 }),
    );
    const req = new NextRequest(`http://localhost/api/v3/activities/${FLOW}/readings`);
    expect((await getReadings(req, { params: Promise.resolve({ activityId: FLOW }) })).status).toBe(
      401,
    );
  });

  it("returns readings, people, person runs, and simulation", async () => {
    authed();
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
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: FLOW,
      runId: "run-sim",
      identity: "Simulated · agent",
      source: "simulated",
    });

    const readingsRes = await getReadings(
      new NextRequest(`http://localhost/api/v3/activities/${FLOW}/readings?organization_id=${ORG}`),
      { params: Promise.resolve({ activityId: FLOW }) },
    );
    const readings = await readingsRes.json();
    expect(readingsRes.status).toBe(200);
    expect(readings.people[0]?.external_user_id).toBe("cand_9");
    expect(readings.people[0]?.readings.reference.value).toBe(0.42);

    const peopleRes = await getPeople(
      new NextRequest(`http://localhost/api/v3/activities/${FLOW}/people?organization_id=${ORG}`),
      { params: Promise.resolve({ activityId: FLOW }) },
    );
    const people = await peopleRes.json();
    expect(people.external_user_ids).toEqual(["cand_9"]);

    const personRes = await getPerson(
      new NextRequest(
        `http://localhost/api/v3/activities/${FLOW}/people/cand_9?organization_id=${ORG}`,
      ),
      { params: Promise.resolve({ activityId: FLOW, externalUserId: "cand_9" }) },
    );
    const person = await personRes.json();
    expect(personRes.status).toBe(200);
    expect(person.runs).toHaveLength(2);
    expect(person.runs[0]?.readings.reference.name).toBe("Reference");

    const simRes = await getSimulation(
      new NextRequest(
        `http://localhost/api/v3/activities/${FLOW}/simulation?organization_id=${ORG}`,
      ),
      { params: Promise.resolve({ activityId: FLOW }) },
    );
    const sim = await simRes.json();
    expect(sim.sample_count).toBe(1);
    expect(sim.samples[0]?.readings.reference.value).toBe(0.42);

    const evidenceDir = "/opt/cursor/artifacts";
    try {
      mkdirSync(evidenceDir, { recursive: true });
    } catch {
      return;
    }
    const evidence = {
      captured_at: new Date().toISOString(),
      note: "Local handler exercise of the four activity reads. Same bodies as GET /api/v3/activities/{activity_id}/...",
      endpoints: [
        {
          method: "GET",
          path: `/api/v3/activities/${FLOW}/readings?organization_id=${ORG}`,
          status: readingsRes.status,
          response: readings,
        },
        {
          method: "GET",
          path: `/api/v3/activities/${FLOW}/people?organization_id=${ORG}`,
          status: peopleRes.status,
          response: people,
        },
        {
          method: "GET",
          path: `/api/v3/activities/${FLOW}/people/cand_9?organization_id=${ORG}`,
          status: personRes.status,
          response: person,
        },
        {
          method: "GET",
          path: `/api/v3/activities/${FLOW}/simulation?organization_id=${ORG}`,
          status: simRes.status,
          response: sim,
        },
      ],
    };
    writeFileSync(`${evidenceDir}/activity-result-endpoints.json`, JSON.stringify(evidence, null, 2));
    writeFileSync(
      `${evidenceDir}/activity-result-endpoints.md`,
      evidence.endpoints
        .map(
          (row) =>
            `## ${row.method} ${row.path}\n\nStatus: ${row.status}\n\n\`\`\`json\n${JSON.stringify(row.response, null, 2)}\n\`\`\`\n`,
        )
        .join("\n"),
    );
  });
});
