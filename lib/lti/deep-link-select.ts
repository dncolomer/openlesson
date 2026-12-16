import { after } from "next/server";
import { termsFor, type ProductAudience } from "@/lib/audience/terminology";
import { activityEditorPublishBody, canvasWorkIsReady } from "@/lib/activity-editor/draft";
import { getActivityEditorDraftByRaw } from "@/lib/activity-editor/draft-store";
import { parseActivityComparisonFields } from "@/lib/lti/activity-comparison";
import { ensureLtiActivityClassMap } from "@/lib/lti/activity-class-map-persist";
import { createLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { catalogItemFromFields, type LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import { createFlowLink } from "@/lib/protocols/flow-links";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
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

export async function resolveDeepLinkSelection(
  body: Record<string, string>,
  organizationId: string,
  audience?: ProductAudience | null,
): Promise<DeepLinkSelectResult> {
  const fields = await bodyWithEditorDraft(body);
  let item = catalogItemFromFields(fields);
  if (!item && String(fields.type || "").trim() === "create_protocol") {
    const ownerUserId = await organizationAdminUserId(organizationId);
    if (!ownerUserId) return { ok: false, status: 400, message: "Organization has no owner" };
    const comparison = parseActivityComparisonFields(fields);
    const created = await createLtiAuthoredProtocol({
      ownerUserId,
      organizationId,
      title: String(fields.name || "").trim(),
      problem: String(fields.problem || "").trim(),
      note: String(fields.note || "").trim(),
      commands: fields.commands || undefined,
      durationMinutes: comparison.durationMinutes,
      openingCanvasScene: fields.openingCanvasScene,
    });
    if (!created.ok) {
      const message =
        created.reason === "name_required"
          ? "Title is required"
          : created.reason === "challenge_required"
            ? termsFor(audience).challengeRequired
            : "Could not create the problem";
      return { ok: false, status: 400, message };
    }
    item = {
      type: "protocol",
      id: created.flow.id,
      name: created.flow.name,
      publicToken: created.flow.publicToken,
    };
    const seedFlowId = created.flow.id;
    scheduleDeepLinkFollowUp(() => ensureProtocolAnswersModelSeed(seedFlowId));
  }
  if (!item) return { ok: false, status: 400, message: "Select a protocol or knowledge region" };
  if (item.type === "protocol") {
    const publicToken = item.publicToken;
    scheduleDeepLinkFollowUp(async () => {
      const ownerUserId = await organizationAdminUserId(organizationId);
      const flow = await getVerificationFlowByToken(publicToken);
      if (!ownerUserId || !flow) return;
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
