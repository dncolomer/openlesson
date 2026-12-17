import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { forgetInvokeSessionsForIdentity, rememberInvokeSession } from "@/lib/extended-commands/invoke";
import { deletePersonData, type PersonDeletionClient } from "@/lib/signed-launch/delete-person";
import {
  deleteDurableRecordsForExternalUser,
  insertWebhookEvent,
  resetDurableIntegrationStore,
  saveSignedLaunchRecord,
} from "@/lib/signed-launch/durable-store";
import { signedLaunchParticipantIdentity } from "@/lib/signed-launch/person-identity";
import { signedIssuer } from "@/lib/signed-launch/urls";
import { ltiParticipantIdentity } from "@/lib/lti/identity";

const ORG_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ORG_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const FLOW_A1 = "11111111-1111-4111-8111-111111111111";
const FLOW_A2 = "22222222-2222-4222-8222-222222222222";
const FLOW_B1 = "33333333-3333-4333-8333-333333333333";
const LMS_ISSUER = "https://lms.example.edu";

type Row = Record<string, unknown>;

function createMemoryClient(tables: Record<string, Row[]>): PersonDeletionClient {
  return {
    from(table: string) {
      const filters: Array<(row: Row) => boolean> = [];
      let deleting = false;
      const matched = () => (tables[table] || []).filter((row) => filters.every((fn) => fn(row)));
      const chain = {
        select: () => chain,
        delete: () => {
          deleting = true;
          return chain;
        },
        eq: (column: string, value: string) => {
          filters.push((row) => String(row[column] ?? "") === String(value));
          return chain;
        },
        in: (column: string, values: string[]) => {
          const set = new Set(values.map(String));
          filters.push((row) => set.has(String(row[column] ?? "")));
          return chain;
        },
        then(
          resolve: (value: { data: Row[] | null; error: null }) => void,
          reject?: (reason: unknown) => void,
        ) {
          try {
            const rows = matched();
            if (deleting) {
              const keep = (tables[table] || []).filter(
                (row) => !filters.every((fn) => fn(row)),
              );
              tables[table] = keep;
            }
            resolve({ data: rows, error: null });
          } catch (error) {
            reject?.(error);
          }
        },
      };
      return chain;
    },
  } as unknown as PersonDeletionClient;
}

function seedTables() {
  const identityA = signedLaunchParticipantIdentity(ORG_A, "cand_9");
  const identityOther = signedLaunchParticipantIdentity(ORG_A, "cand_8");
  const identityB = signedLaunchParticipantIdentity(ORG_B, "cand_9");
  const ltiIdentity = ltiParticipantIdentity(LMS_ISSUER, "cand_9");
  const tables: Record<string, Row[]> = {
    lti_platforms: [
      { id: "plat-a", organization_id: ORG_A, issuer: LMS_ISSUER },
      { id: "plat-b", organization_id: ORG_B, issuer: LMS_ISSUER },
    ],
    verify_flows: [
      { id: FLOW_A1, organization_id: ORG_A },
      { id: FLOW_A2, organization_id: ORG_A },
      { id: FLOW_B1, organization_id: ORG_B },
    ],
    sessions: [
      {
        id: "sess-a1",
        identity: identityA,
        organization_id: ORG_A,
        verify_flow_id: FLOW_A1,
        status: "active",
      },
      {
        id: "sess-a2",
        identity: identityA,
        organization_id: ORG_A,
        verify_flow_id: FLOW_A2,
        status: "completed",
      },
      {
        id: "sess-a-other",
        identity: identityOther,
        organization_id: ORG_A,
        verify_flow_id: FLOW_A1,
        status: "completed",
      },
      {
        id: "sess-b",
        identity: identityB,
        organization_id: ORG_B,
        verify_flow_id: FLOW_B1,
        status: "completed",
      },
      {
        id: "sess-lti",
        identity: ltiIdentity,
        organization_id: ORG_A,
        verify_flow_id: FLOW_A1,
        status: "completed",
      },
    ],
    proof_of_work: [
      { id: "pow-a1", session_id: "sess-a1" },
      { id: "pow-a2", session_id: "sess-a2" },
      { id: "pow-other", session_id: "sess-a-other" },
      { id: "pow-b", session_id: "sess-b" },
      { id: "pow-lti", session_id: "sess-lti" },
    ],
    session_embeddings: [
      { id: "emb-a1", identity: identityA, session_id: "sess-a1", flow_id: FLOW_A1 },
      { id: "emb-a2", identity: identityA, session_id: "sess-a2", flow_id: FLOW_A2 },
      { id: "emb-other", identity: identityOther, session_id: "sess-a-other", flow_id: FLOW_A1 },
      { id: "emb-b", identity: identityB, session_id: "sess-b", flow_id: FLOW_B1 },
      { id: "emb-lti", identity: ltiIdentity, session_id: "sess-lti", flow_id: FLOW_A1 },
    ],
    session_embedding_vectors: [{ session_embedding_id: "emb-a1", embedding_model_id: "m" }],
    session_embedding_jobs: [{ id: "job-a1", session_embedding_id: "emb-a1" }],
    session_model_embeddings: [{ id: "model-a1", session_embedding_id: "emb-a1" }],
    session_reference_distances: [{ id: "dist-a1", session_embedding_id: "emb-a1" }],
    signed_launch_tokens: [],
    outbound_webhook_events: [],
    lti_launches: [
      { id: "launch-a", platform_id: "plat-a", identity: ltiIdentity, sub: "cand_9" },
      { id: "launch-other", platform_id: "plat-a", identity: "lti:https://lms.example.edu:other", sub: "other" },
      { id: "launch-b", platform_id: "plat-b", identity: ltiIdentity, sub: "cand_9" },
    ],
  };
  return { tables, identityA, identityOther, identityB, ltiIdentity };
}

describe("signedLaunchParticipantIdentity", () => {
  it("stores partner identity as lti:https://signed.uncertain.systems/{org}:{external_user_id}", () => {
    expect(signedIssuer(ORG_A)).toBe(`https://signed.uncertain.systems/${ORG_A}`);
    expect(signedLaunchParticipantIdentity(ORG_A, "cand_9")).toBe(
      `lti:https://signed.uncertain.systems/${ORG_A}:cand_9`,
    );
    expect(signedLaunchParticipantIdentity(ORG_A, "cand_9")).not.toBe(
      signedLaunchParticipantIdentity(ORG_B, "cand_9"),
    );
  });
});

describe("deletePersonData", () => {
  beforeEach(() => {
    resetDurableIntegrationStore();
  });

  it("deletes the person's rows across activities and leaves other people and orgs", async () => {
    const { tables, identityA, identityOther, identityB } = seedTables();
    const first = await deletePersonData({
      organizationId: ORG_A,
      externalUserId: "cand_9",
      client: createMemoryClient(tables),
    });
    expect(first.deleted).toBe(true);
    expect(first.identity).toBe(identityA);
    expect(first.counts.sessions).toBe(3);
    expect(first.counts.proof_of_work).toBe(3);
    expect(first.counts.session_embeddings).toBe(3);
    expect(first.counts.lti_launches).toBe(1);
    expect(tables.sessions.map((row) => row.id).sort()).toEqual(["sess-a-other", "sess-b"]);
    expect(tables.proof_of_work.map((row) => row.id).sort()).toEqual(["pow-b", "pow-other"]);
    expect(tables.session_embeddings.map((row) => row.id).sort()).toEqual(["emb-b", "emb-other"]);
    expect(tables.session_embedding_jobs).toEqual([]);
    expect(tables.lti_launches.map((row) => row.id).sort()).toEqual(["launch-b", "launch-other"]);
    expect(tables.sessions.some((row) => row.identity === identityOther)).toBe(true);
    expect(tables.sessions.some((row) => row.identity === identityB)).toBe(true);

    const again = await deletePersonData({
      organizationId: ORG_A,
      externalUserId: "cand_9",
      client: createMemoryClient(tables),
    });
    expect(again.counts).toEqual({
      sessions: 0,
      proof_of_work: 0,
      session_embeddings: 0,
      signed_launch_tokens: 0,
      outbound_webhook_events: 0,
      lti_launches: 0,
    });
  });

  it("returns zero counts for an unknown external_user_id", async () => {
    const { tables } = seedTables();
    const result = await deletePersonData({
      organizationId: ORG_A,
      externalUserId: "nobody",
      client: createMemoryClient(tables),
    });
    expect(result.counts.sessions).toBe(0);
    expect(tables.sessions).toHaveLength(5);
  });

  it("clears durable launch tokens and webhook events in the calling org only", async () => {
    await saveSignedLaunchRecord({
      jti: "jti-a",
      organizationId: ORG_A,
      role: "user",
      externalUserId: "cand_9",
      externalContextId: "job",
      activityId: FLOW_A1,
      returnUrl: null,
      webhookUrl: null,
      webhookSecret: "whsec_a",
      expiresAtMs: Date.now() + 60_000,
      consumedAtMs: null,
    });
    await saveSignedLaunchRecord({
      jti: "jti-b",
      organizationId: ORG_B,
      role: "user",
      externalUserId: "cand_9",
      externalContextId: "job",
      activityId: FLOW_B1,
      returnUrl: null,
      webhookUrl: null,
      webhookSecret: "whsec_b",
      expiresAtMs: Date.now() + 60_000,
      consumedAtMs: null,
    });
    await insertWebhookEvent({
      id: "wh-a",
      organizationId: ORG_A,
      event: "activity.completed",
      idempotencyKey: "emb-a1",
      url: "https://hooks.example/a",
      secret: "whsec_a",
      body: JSON.stringify({
        event: "activity.completed",
        external_user_id: "cand_9",
        identity: signedLaunchParticipantIdentity(ORG_A, "cand_9"),
      }),
      status: "delivered",
      attempts: 1,
      nextAttemptAtMs: Date.now(),
      lastStatusCode: 200,
      lastError: null,
    });
    await insertWebhookEvent({
      id: "wh-b",
      organizationId: ORG_B,
      event: "activity.completed",
      idempotencyKey: "emb-b",
      url: "https://hooks.example/b",
      secret: "whsec_b",
      body: JSON.stringify({
        event: "activity.completed",
        external_user_id: "cand_9",
        identity: signedLaunchParticipantIdentity(ORG_B, "cand_9"),
      }),
      status: "delivered",
      attempts: 1,
      nextAttemptAtMs: Date.now(),
      lastStatusCode: 200,
      lastError: null,
    });
    const { tables } = seedTables();
    const result = await deletePersonData({
      organizationId: ORG_A,
      externalUserId: "cand_9",
      client: createMemoryClient(tables),
    });
    expect(result.counts.signed_launch_tokens).toBe(1);
    expect(result.counts.outbound_webhook_events).toBe(1);
    const leftover = deleteDurableRecordsForExternalUser({
      organizationId: ORG_B,
      externalUserId: "cand_9",
      identities: [signedLaunchParticipantIdentity(ORG_B, "cand_9")],
    });
    expect(leftover.signedLaunchTokens).toBe(1);
    expect(leftover.webhookEvents).toBe(1);
  });
});

describe("proof_of_work column selection", () => {
  it("selects only id after drop_xai_file_columns", () => {
    const src = readFileSync(join(__dirname, "../../lib/signed-launch/delete-person.ts"), "utf8");
    expect(src).not.toContain("xai_file_id");
    expect(src).toContain('listed(client, "proof_of_work", "id"');
  });
});

describe("forgetInvokeSessionsForIdentity", () => {
  it("drops in-memory invoke sessions for that identity", () => {
    rememberInvokeSession({
      id: "sess-a1",
      identity: signedLaunchParticipantIdentity(ORG_A, "cand_9"),
      verifyFlowId: FLOW_A1,
      privateToken: "tok",
    });
    forgetInvokeSessionsForIdentity(signedLaunchParticipantIdentity(ORG_A, "cand_9"));
  });
});
