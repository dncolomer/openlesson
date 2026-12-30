import { after } from "next/server";
import { termsFor, type ProductAudience } from "@/lib/audience/terminology";
import { activityEditorPublishBody, canvasWorkIsReady } from "@/lib/activity-editor/draft";
import { parseProfessorPathRaw } from "@/lib/activity-editor/reference-trace";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { parseActivityComparisonFields } from "@/lib/lti/activity-comparison";
import { ensureLtiActivityClassMap } from "@/lib/lti/activity-class-map-persist";
import { createLtiAuthoredProtocol, updateLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { catalogItemFromFields, type LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import { resolveOrgEmbeddingsApiKey } from "@/lib/embeddings/org-keys";
import { getFlowcfgCatalogProblem, normalizeFlowcfgTags } from "@/lib/flowcfg-embeddings-api";
import { prepareProblem } from "@/lib/prepare-problem";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { createFlowLink } from "@/lib/protocols/flow-links";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import { organizationAdminUserId } from "@/lib/lti/store";

export type DeepLinkSelectResult =
  | { ok: true; item: LtiDeepLinkCatalogItem }
  | { ok: false; status: number; message: string };

function scheduleDeepLinkFollowUp(task: () => Promise<unknown> | void) {
  const run = () => {
    void Promise.resolve(task()).catch(() => undefined);
  };
  try {
    after(run);
  } catch {
    run();
  }
}

async function attachActivityClassMap(input: {
  body: Record<string, string>;
  ownerUserId: string;
  organizationId: string;
  flow: VerificationFlow;
}): Promise<{ regionId: string | null }> {
  const plan = parseActivityComparisonFields(input.body, input.flow.name);
  const map = await ensureLtiActivityClassMap({
    ownerUserId: input.ownerUserId,
    organizationId: input.organizationId,
    flow: input.flow,
  });
  if (plan.createReference) {
    await createFlowLink({
      ownerUserId: input.ownerUserId,
      flowId: input.flow.id,
      label: "reference",
    });
  }
  return { regionId: map.id };
}

async function bodyWithEditorDraft(body: Record<string, string>): Promise<Record<string, string>> {
  const token = String(body.draftToken || "").trim();
  if (!token) return body;
  const record = await getActivityEditorDraftByRaw(token);
  if (!record) return body;
  const merged = activityEditorPublishBody(record.payload, body);
  if (canvasWorkIsReady(record.payload.reference)) merged.createReference = "1";
  return merged;
}

async function createProtocolFromFields(input: {
  fields: Record<string, string>;
  organizationId: string;
  audience?: ProductAudience | null;
  embeddingsProblemId?: string | null;
  title?: string;
  problem?: string;
}): Promise<DeepLinkSelectResult> {
  const ownerUserId = await organizationAdminUserId(input.organizationId);
  if (!ownerUserId) return { ok: false, status: 400, message: "Organization has no owner" };
  const comparison = parseActivityComparisonFields(input.fields);
  const created = await createLtiAuthoredProtocol({
    ownerUserId,
    organizationId: input.organizationId,
    title: String(input.title ?? input.fields.name ?? "").trim(),
    problem: String(input.problem ?? input.fields.problem ?? "").trim(),
    note: String(input.fields.note || "").trim(),
    commands: input.fields.commands || undefined,
    durationMinutes: comparison.durationMinutes,
    openingCanvasScene: input.fields.openingCanvasScene,
    embeddingsProblemId: input.embeddingsProblemId,
  });
  if (!created.ok) {
    const message =
      created.reason === "name_required"
        ? "Title is required"
        : created.reason === "challenge_required"
          ? termsFor(input.audience).challengeRequired
          : "Could not create the problem";
    return { ok: false, status: 400, message };
  }
  const professorRaw = parseProfessorPathRaw(input.fields.referenceRaw);
  const tags = normalizeFlowcfgTags(
    String(input.fields.tags || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  );
  const flow = { ...created.flow, embeddingsTags: tags.length ? tags : created.flow.embeddingsTags };
  scheduleDeepLinkFollowUp(() =>
    prepareProblem({
      flow,
      embeddingsProblemId: input.embeddingsProblemId,
      professorRaw,
      correction: input.fields.correction === "1",
    }),
  );
  return {
    ok: true,
    item: {
      type: "protocol",
      id: created.flow.id,
      name: created.flow.name,
      publicToken: created.flow.publicToken,
      text: String(created.flow.topic || created.flow.name || "").trim(),
    },
  };
}

function existingActivityId(fields: Record<string, string>): string {
  return String(
    fields.activity_id || fields.activityId || fields.sourceActivityId || "",
  ).trim();
}

async function updateProtocolFromFields(input: {
  fields: Record<string, string>;
  organizationId: string;
  audience?: ProductAudience | null;
  activityId: string;
}): Promise<DeepLinkSelectResult> {
  const ownerUserId = await organizationAdminUserId(input.organizationId);
  if (!ownerUserId) return { ok: false, status: 400, message: "Organization has no owner" };
  const comparison = parseActivityComparisonFields(input.fields);
  const updated = await updateLtiAuthoredProtocol({
    ownerUserId,
    organizationId: input.organizationId,
    activityId: input.activityId,
    title: String(input.fields.name || "").trim(),
    problem: String(input.fields.problem || "").trim(),
    note: String(input.fields.note || "").trim(),
    commands: input.fields.commands || undefined,
    durationMinutes: comparison.durationMinutes,
    openingCanvasScene: input.fields.openingCanvasScene,
  });
  if (!updated.ok) {
    if (updated.reason === "not_found") {
      return { ok: false, status: 404, message: "Activity not found in this organization" };
    }
    const message =
      updated.reason === "name_required"
        ? "Title is required"
        : updated.reason === "challenge_required"
          ? termsFor(input.audience).challengeRequired
          : "Could not save the activity";
    return { ok: false, status: 400, message };
  }
  const professorRaw = parseProfessorPathRaw(input.fields.referenceRaw);
  const tags = normalizeFlowcfgTags(
    String(input.fields.tags || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  );
  const flow = {
    ...updated.flow,
    embeddingsTags: tags.length ? tags : updated.flow.embeddingsTags,
  };
  scheduleDeepLinkFollowUp(() =>
    prepareProblem({
      flow,
      embeddingsProblemId: updated.flow.embeddingsProblemId,
      professorRaw,
      correction: input.fields.correction === "1",
    }),
  );
  return {
    ok: true,
    item: {
      type: "protocol",
      id: updated.flow.id,
      name: updated.flow.name,
      publicToken: updated.flow.publicToken,
      text: String(updated.flow.topic || updated.flow.name || "").trim(),
    },
  };
}

export async function resolveDeepLinkSelection(
  body: Record<string, string>,
  organizationId: string,
  audience?: ProductAudience | null,
): Promise<DeepLinkSelectResult> {
  const fields = await bodyWithEditorDraft(body);
  let item = catalogItemFromFields(fields);
  const type = String(fields.type || "").trim();
  if (!item && type === "catalog_problem") {
    const embeddingsProblemId = String(fields.embeddingsProblemId || fields.id || "").trim();
    if (!embeddingsProblemId) return { ok: false, status: 400, message: "Select a catalog problem" };
    const apiKey = await resolveOrgEmbeddingsApiKey(organizationId);
    const fetched = await getFlowcfgCatalogProblem(embeddingsProblemId, {
      apiKey: apiKey || undefined,
    });
    if (!fetched.ok) return { ok: false, status: 400, message: "Catalog problem was not found" };
    const created = await createProtocolFromFields({
      fields,
      organizationId,
      audience,
      embeddingsProblemId,
      title: fetched.problem.title || String(fields.name || "").trim(),
      problem: fetched.problem.statement || String(fields.problem || "").trim(),
    });
    if (!created.ok) return created;
    item = created.item;
  }
  const activityId = existingActivityId(fields);
  if (!item && (type === "update_protocol" || (type === "create_protocol" && activityId))) {
    if (!activityId) return { ok: false, status: 400, message: "activity_id is required to edit" };
    const updated = await updateProtocolFromFields({
      fields,
      organizationId,
      audience,
      activityId,
    });
    if (!updated.ok) return updated;
    item = updated.item;
  }
  if (!item && type === "create_protocol") {
    const created = await createProtocolFromFields({ fields, organizationId, audience });
    if (!created.ok) return created;
    item = created.item;
  }
  if (!item) return { ok: false, status: 400, message: "Select a catalog problem or create a new one" };
  if (item.type === "protocol") {
    const publicToken = item.publicToken;
    scheduleDeepLinkFollowUp(async () => {
      const ownerUserId = await organizationAdminUserId(organizationId);
      const flow = await getVerificationFlowByToken(publicToken);
      if (!ownerUserId || !flow) return;
      if (flow.embeddingsProblemId) {
        const tags = normalizeFlowcfgTags(
          String(fields.tags || "")
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        );
        await prepareProblem({
          flow: { ...flow, embeddingsTags: tags.length ? tags : flow.embeddingsTags },
          embeddingsProblemId: flow.embeddingsProblemId,
          professorRaw: parseProfessorPathRaw(fields.referenceRaw),
          correction: fields.correction === "1",
        });
      }
      await attachActivityClassMap({
        body: fields,
        ownerUserId,
        organizationId,
        flow,
      });
    });
  }
  return { ok: true, item };
}
