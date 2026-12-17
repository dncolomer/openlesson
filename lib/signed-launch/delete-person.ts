/**
 * Org-scoped erasure of one person's Uncertain Systems app rows.
 * Keyed by the partner external_user_id (signed-launch identity, plus LTI
 * `sub` on platforms that belong to the same organization).
 *
 * Does not call the embeddings service or delete leftover BlobStore / xAI files.
 */

import { forgetInvokeSessionsForIdentity } from "@/lib/extended-commands/invoke";
import { ltiParticipantIdentity } from "@/lib/lti/identity";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  deleteDurableRecordsForExternalUser,
  durableDatabaseEnabled,
} from "@/lib/signed-launch/durable-store";
import { signedLaunchParticipantIdentity } from "@/lib/signed-launch/person-identity";

export type PersonDeletionCounts = {
  sessions: number;
  proof_of_work: number;
  session_embeddings: number;
  signed_launch_tokens: number;
  outbound_webhook_events: number;
  lti_launches: number;
};

export type DeletePersonDataResult = {
  deleted: true;
  external_user_id: string;
  identity: string;
  identities: string[];
  counts: PersonDeletionCounts;
};

type QueryResult<T> = { data: T | null; error: { message: string } | null };

type Filter = {
  eq: (column: string, value: string) => Filter;
  in: (column: string, values: string[]) => Filter;
  then: PromiseLike<QueryResult<Record<string, unknown>[]>>["then"];
};

type Table = {
  select: (columns: string) => Filter;
  delete: () => Filter;
};

export type PersonDeletionClient = {
  from: (table: string) => Table;
};

const ID_CHUNK = 200;

function emptyCounts(): PersonDeletionCounts {
  return {
    sessions: 0,
    proof_of_work: 0,
    session_embeddings: 0,
    signed_launch_tokens: 0,
    outbound_webhook_events: 0,
    lti_launches: 0,
  };
}

function asId(value: unknown): string {
  return String(value || "").trim();
}

function unique(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}

async function listed(
  client: PersonDeletionClient,
  table: string,
  columns: string,
  apply: (filter: Filter) => Filter,
): Promise<Record<string, unknown>[]> {
  const { data, error } = await apply(client.from(table).select(columns));
  if (error) throw new Error(error.message);
  return data || [];
}

async function deleteIds(
  client: PersonDeletionClient,
  table: string,
  ids: string[],
): Promise<number> {
  const all = unique(ids);
  if (!all.length) return 0;
  let removed = 0;
  for (let i = 0; i < all.length; i += ID_CHUNK) {
    const chunk = all.slice(i, i + ID_CHUNK);
    const { error } = await client.from(table).delete().in("id", chunk);
    if (error) throw new Error(error.message);
    removed += chunk.length;
  }
  return removed;
}

function webhookBodyMatchesPerson(
  body: string,
  input: { externalUserId: string; identities: string[] },
): boolean {
  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    const external = String(parsed.external_user_id || parsed.externalUserId || "").trim();
    if (external && external === input.externalUserId) return true;
    const identity = String(parsed.identity || "").trim();
    if (identity && input.identities.includes(identity)) return true;
    return false;
  } catch {
    return false;
  }
}

export async function identitiesForOrganizationPerson(input: {
  client: PersonDeletionClient;
  organizationId: string;
  externalUserId: string;
}): Promise<string[]> {
  const identities = new Set<string>();
  const signed = signedLaunchParticipantIdentity(input.organizationId, input.externalUserId);
  if (signed) identities.add(signed);
  const platforms = await listed(input.client, "lti_platforms", "issuer", (q) =>
    q.eq("organization_id", input.organizationId),
  );
  for (const row of platforms) {
    const identity = ltiParticipantIdentity(String(row.issuer || ""), input.externalUserId);
    if (identity) identities.add(identity);
  }
  return [...identities];
}

export async function deletePersonData(input: {
  organizationId: string;
  externalUserId: string;
  client?: PersonDeletionClient;
}): Promise<DeletePersonDataResult> {
  const organizationId = String(input.organizationId || "").trim();
  const externalUserId = String(input.externalUserId || "").trim();
  if (!organizationId) throw new Error("organization_id is required");
  if (!externalUserId) throw new Error("external_user_id is required");

  const client = input.client || (createAdminClient() as unknown as PersonDeletionClient);
  const identity = signedLaunchParticipantIdentity(organizationId, externalUserId);
  const identities = await identitiesForOrganizationPerson({
    client,
    organizationId,
    externalUserId,
  });
  const counts = emptyCounts();

  const flows = await listed(client, "verify_flows", "id", (q) =>
    q.eq("organization_id", organizationId),
  );
  const flowIds = unique(flows.map((row) => asId(row.id)));

  const sessionsByOrg = identities.length
    ? await listed(client, "sessions", "id, identity, organization_id, verify_flow_id", (q) =>
        q.in("identity", identities).eq("organization_id", organizationId),
      )
    : [];
  const sessionsByFlow =
    identities.length && flowIds.length
      ? await listed(client, "sessions", "id, identity, organization_id, verify_flow_id", (q) =>
          q.in("identity", identities).in("verify_flow_id", flowIds),
        )
      : [];
  const sessionIds = unique([
    ...sessionsByOrg.map((row) => asId(row.id)),
    ...sessionsByFlow.map((row) => asId(row.id)),
  ]);

  const embeddingsBySession =
    identities.length && sessionIds.length
      ? await listed(client, "session_embeddings", "id", (q) =>
          q.in("identity", identities).in("session_id", sessionIds),
        )
      : [];
  const embeddingsByFlow =
    identities.length && flowIds.length
      ? await listed(client, "session_embeddings", "id", (q) =>
          q.in("identity", identities).in("flow_id", flowIds),
        )
      : [];
  const embeddingsByIdentityOnly = identities.length
    ? await listed(client, "session_embeddings", "id, session_id, flow_id, owner_user_id", (q) =>
        q.in("identity", identities),
      )
    : [];
  const orgFlow = new Set(flowIds);
  const orgSessions = new Set(sessionIds);
  const scopedOrphanEmbeddings = embeddingsByIdentityOnly.filter((row) => {
    const sessionId = asId(row.session_id);
    const flowId = asId(row.flow_id);
    if (sessionId && orgSessions.has(sessionId)) return true;
    if (flowId && orgFlow.has(flowId)) return true;
    return false;
  });
  const embeddingIds = unique([
    ...embeddingsBySession.map((row) => asId(row.id)),
    ...embeddingsByFlow.map((row) => asId(row.id)),
    ...scopedOrphanEmbeddings.map((row) => asId(row.id)),
  ]);
  if (embeddingIds.length) {
    const byEmbedding = (table: string) =>
      listed(client, table, "id", (q) => q.in("session_embedding_id", embeddingIds));
    await deleteIds(
      client,
      "session_embedding_jobs",
      (await byEmbedding("session_embedding_jobs")).map((row) => asId(row.id)),
    );
    await deleteIds(
      client,
      "session_model_embeddings",
      (await byEmbedding("session_model_embeddings")).map((row) => asId(row.id)),
    );
    await deleteIds(
      client,
      "session_reference_distances",
      (await byEmbedding("session_reference_distances")).map((row) => asId(row.id)),
    );
    const vectors = await listed(client, "session_embedding_vectors", "session_embedding_id", (q) =>
      q.in("session_embedding_id", embeddingIds),
    );
    if (vectors.length) {
      const { error } = await client
        .from("session_embedding_vectors")
        .delete()
        .in("session_embedding_id", embeddingIds);
      if (error) throw new Error(error.message);
    }
  }
  counts.session_embeddings = await deleteIds(client, "session_embeddings", embeddingIds);

  const powRows = sessionIds.length
    ? await listed(client, "proof_of_work", "id, xai_file_id", (q) => q.in("session_id", sessionIds))
    : [];
  counts.proof_of_work = await deleteIds(
    client,
    "proof_of_work",
    powRows.map((row) => asId(row.id)),
  );

  counts.sessions = await deleteIds(client, "sessions", sessionIds);

  if (durableDatabaseEnabled()) {
    const launchTokens = await listed(
      client,
      "signed_launch_tokens",
      "jti, organization_id, external_user_id",
      (q) => q.eq("organization_id", organizationId).eq("external_user_id", externalUserId),
    );
    if (launchTokens.length) {
      const { error } = await client
        .from("signed_launch_tokens")
        .delete()
        .eq("organization_id", organizationId)
        .eq("external_user_id", externalUserId);
      if (error) throw new Error(error.message);
      counts.signed_launch_tokens = launchTokens.length;
    }
    const webhookRows = await listed(
      client,
      "outbound_webhook_events",
      "id, body, organization_id",
      (q) => q.eq("organization_id", organizationId),
    );
    const webhookIds = webhookRows
      .filter((row) =>
        webhookBodyMatchesPerson(String(row.body || ""), { externalUserId, identities }),
      )
      .map((row) => asId(row.id));
    counts.outbound_webhook_events = await deleteIds(client, "outbound_webhook_events", webhookIds);
  } else {
    const durable = deleteDurableRecordsForExternalUser({
      organizationId,
      externalUserId,
      identities,
    });
    counts.signed_launch_tokens = durable.signedLaunchTokens;
    counts.outbound_webhook_events = durable.webhookEvents;
  }

  const platforms = await listed(client, "lti_platforms", "id, issuer", (q) =>
    q.eq("organization_id", organizationId),
  );
  const platformIds = unique(platforms.map((row) => asId(row.id)));
  if (platformIds.length) {
    const launches = await listed(client, "lti_launches", "id, identity, sub, platform_id", (q) =>
      q.in("platform_id", platformIds),
    );
    const launchIds = launches
      .filter((row) => {
        const sub = asId(row.sub);
        const launchIdentity = asId(row.identity);
        return sub === externalUserId || identities.includes(launchIdentity);
      })
      .map((row) => asId(row.id));
    counts.lti_launches = await deleteIds(client, "lti_launches", launchIds);
  }

  for (const id of identities) forgetInvokeSessionsForIdentity(id);

  return {
    deleted: true,
    external_user_id: externalUserId,
    identity,
    identities,
    counts,
  };
}
