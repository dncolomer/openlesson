import { after } from "next/server";
import { parseActivityComparisonFields } from "@/lib/lti/activity-comparison";
import { ensureLtiActivityClassMap } from "@/lib/lti/activity-class-map-persist";
import { createLtiAuthoredProtocol } from "@/lib/lti/deep-link-author";
import { catalogItemFromFields, type LtiDeepLinkCatalogItem } from "@/lib/lti/deep-link";
import { createFlowLink } from "@/lib/protocols/flow-links";
import { ensureProtocolAnswersModelSeed } from "@/lib/protocols/ensure-answers-model-seed";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import { organizationAdminUserId } from "@/lib/lti/store";
import {
  enqueueRegionSimulation,
  tickRegionSimulationJob,
} from "@/lib/regions/region-simulation-jobs";
import { problemsForSimulationFlow } from "@/lib/regions/region-simulation-run";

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
  if (!plan.simulate || !plan.strategies.length) return { regionId: map.id };
  const job = await enqueueRegionSimulation({
    ownerUserId: input.ownerUserId,
    organizationId: input.organizationId,
    family: "exploration",
    name: plan.regionName,
    kind: "verification",
    regionId: map.id,
    flows: [
      {
        id: input.flow.id,
        name: input.flow.name,
        problems: problemsForSimulationFlow(input.flow),
        answersModelSeed: input.flow.answersModelSeed ?? null,
      },
    ],
    strategies: plan.strategies,
    samplesPerStrategy: plan.samplesPerStrategy,
    includeHumanData: false,
    followUp: plan.includeAiUse
      ? {
          family: "ai_use",
          catalogIds: plan.aiUseCatalogIds,
          samplesPerAiUse: plan.samplesPerAiUse,
        }
      : null,
  });
  scheduleDeepLinkFollowUp(() => tickRegionSimulationJob(job.id));
  return { regionId: map.id || job.region_id };
}

export async function resolveDeepLinkSelection(
  body: Record<string, string>,
  organizationId: string,
): Promise<DeepLinkSelectResult> {
  let item = catalogItemFromFields(body);
  if (!item && String(body.type || "").trim() === "create_protocol") {
    const ownerUserId = await organizationAdminUserId(organizationId);
    if (!ownerUserId) return { ok: false, status: 400, message: "Organization has no owner" };
    const comparison = parseActivityComparisonFields(body);
    const created = await createLtiAuthoredProtocol({
      ownerUserId,
      organizationId,
      title: String(body.name || "").trim(),
      problem: String(body.problem || "").trim(),
      note: String(body.note || "").trim(),
      commands: body.commands || undefined,
      durationMinutes: comparison.durationMinutes,
    });
    if (!created.ok) {
      const message =
        created.reason === "name_required"
          ? "Title is required"
          : created.reason === "challenge_required"
            ? "Problem is required"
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
        body,
        ownerUserId,
        organizationId,
        flow,
      });
    });
  }
  return { ok: true, item };
}
