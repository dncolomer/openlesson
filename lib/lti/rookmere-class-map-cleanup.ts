/**
 * Non-destructive Rookmere LTI class-map cleanup plan.
 * Does not talk to a database. The apply script prints and optionally writes
 * these rows; it never DELETE-s knowledge_regions or verify_flows.
 */

import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import {
  isLtiClassMapParentRow,
  LTI_CLASS_MAP_UNLINKED_MARKER,
  pickLtiActivityClassMap,
  type LtiClassMapRegionRow,
} from "@/lib/lti/activity-class-map";

export const ROOKMERE_DEMO_TAG = "[PROD:BAYES-VERIFY-PATH-DEMO-V1]";
export const ROOKMERE_MOODLE_SANDBOX_ACTIVITY = "Moodle sandbox demo";

export type RookmereFlowRow = {
  id: string;
  name: string | null;
  topic: string | null;
  organization_id: string | null;
};

export type RookmereTopicUpdate = {
  table: "verify_flows";
  id: string;
  name: string;
  fromTopic: string;
  toTopic: string;
};

export type RookmereRegionUnlink = {
  table: "knowledge_regions";
  id: string;
  name: string;
  verifyFlowId: string;
  keepRegionId: string;
  fromDescription: string;
  toDescription: string;
};

export type RookmereClassMapCleanupPlan = {
  organizationId: string;
  topicUpdates: RookmereTopicUpdate[];
  unlinkRegions: RookmereRegionUnlink[];
  keptRegions: Array<{ flowId: string; regionId: string; name: string }>;
  deleteRows: [];
};

export function stripRookmereDemoTag(topic: string): string {
  return String(topic || "")
    .replace(/\s*\[PROD:BAYES-VERIFY-PATH-DEMO-V1\]\s*/gi, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function text(value: unknown): string {
  return String(value || "").trim();
}

function appendUnlinkMarker(description: string): string {
  const current = String(description || "").trim();
  if (current.includes(LTI_CLASS_MAP_UNLINKED_MARKER)) return current;
  return current ? `${current}\n${LTI_CLASS_MAP_UNLINKED_MARKER}` : LTI_CLASS_MAP_UNLINKED_MARKER;
}

export function planRookmereClassMapCleanup(input: {
  flows: readonly RookmereFlowRow[];
  regions: readonly LtiClassMapRegionRow[];
}): RookmereClassMapCleanupPlan {
  const topicUpdates: RookmereTopicUpdate[] = [];
  for (const flow of input.flows) {
    if (text(flow.organization_id) !== ROOKMERE_ORGANIZATION_ID) continue;
    const name = text(flow.name);
    const topic = String(flow.topic || "");
    const isSandbox = name.toLowerCase() === ROOKMERE_MOODLE_SANDBOX_ACTIVITY.toLowerCase();
    if (!isSandbox && !topic.includes("PROD:BAYES-VERIFY-PATH-DEMO-V1")) continue;
    const next = stripRookmereDemoTag(topic);
    if (next === topic.trim()) continue;
    topicUpdates.push({
      table: "verify_flows",
      id: flow.id,
      name,
      fromTopic: topic,
      toTopic: next,
    });
  }

  const byFlow = new Map<string, LtiClassMapRegionRow[]>();
  for (const row of input.regions) {
    const flowId = text(row.verify_flow_id);
    if (!flowId) continue;
    const list = byFlow.get(flowId) || [];
    list.push(row);
    byFlow.set(flowId, list);
  }

  const unlinkRegions: RookmereRegionUnlink[] = [];
  const keptRegions: Array<{ flowId: string; regionId: string; name: string }> = [];
  const rookmereFlowIds = new Set(
    input.flows
      .filter((flow) => text(flow.organization_id) === ROOKMERE_ORGANIZATION_ID)
      .map((flow) => flow.id),
  );

  for (const [flowId, rows] of byFlow) {
    if (!rookmereFlowIds.has(flowId)) continue;
    const parents = rows.filter(isLtiClassMapParentRow);
    if (parents.length <= 1) {
      const keep = pickLtiActivityClassMap(parents);
      if (keep) {
        keptRegions.push({ flowId, regionId: text(keep.id), name: text(keep.name) });
      }
      continue;
    }
    const keep = pickLtiActivityClassMap(parents);
    if (!keep) continue;
    keptRegions.push({ flowId, regionId: text(keep.id), name: text(keep.name) });
    for (const extra of parents) {
      if (text(extra.id) === text(keep.id)) continue;
      const fromDescription = String(extra.description || "");
      unlinkRegions.push({
        table: "knowledge_regions",
        id: text(extra.id),
        name: text(extra.name) || "Knowledge region",
        verifyFlowId: flowId,
        keepRegionId: text(keep.id),
        fromDescription,
        toDescription: appendUnlinkMarker(fromDescription),
      });
    }
  }

  return {
    organizationId: ROOKMERE_ORGANIZATION_ID,
    topicUpdates,
    unlinkRegions,
    keptRegions,
    deleteRows: [],
  };
}
