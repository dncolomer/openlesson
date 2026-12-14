#!/usr/bin/env npx vite-node
/**
 * Dry-run (default) Rookmere LTI class-map cleanup.
 *
 * NOT a deploy migration. Schema stays the single baseline in
 * supabase/migrations/. Run this by hand after review:
 *
 *   npx vite-node --config vitest.config.ts scripts/rookmere-lti-class-map-cleanup.ts
 *   APPLY=1 npx vite-node --config vitest.config.ts scripts/rookmere-lti-class-map-cleanup.ts
 *
 * Writes only:
 * - verify_flows.topic: strip [PROD:BAYES-VERIFY-PATH-DEMO-V1] from the
 *   Moodle sandbox demo activity (and any other Rookmere topic that still
 *   carries that tag)
 * - knowledge_regions.verify_flow_id = NULL plus an unlink marker in
 *   description, for extra parent regions on the same LTI-linked flow
 *
 * Never DELETE-s rows. Cluster children are left alone.
 */

import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { ROOKMERE_ORGANIZATION_ID } from "@/lib/demo/rookmere-brand";
import { planRookmereClassMapCleanup } from "@/lib/lti/rookmere-class-map-cleanup";

const apply = process.env.APPLY === "1";

async function main() {
  if (!isSupabaseAdminConfigured()) {
    console.error("Supabase admin is not configured. This script is not part of deploy.");
    process.exit(1);
  }
  const admin = createAdminClient();
  const { data: flows, error: flowError } = await admin
    .from("verify_flows")
    .select("id, name, topic, organization_id")
    .eq("organization_id", ROOKMERE_ORGANIZATION_ID);
  if (flowError) throw new Error(flowError.message);
  const { data: regions, error: regionError } = await admin
    .from("knowledge_regions")
    .select(
      "id, name, description, created_at, subject_count, verify_flow_id, embedding_model_id, organization_id",
    )
    .eq("organization_id", ROOKMERE_ORGANIZATION_ID);
  if (regionError) throw new Error(regionError.message);
  const plan = planRookmereClassMapCleanup({ flows: flows || [], regions: regions || [] });
  console.log(JSON.stringify({ apply, plan }, null, 2));
  if (!apply) {
    console.log("Dry-run only. Re-run with APPLY=1 to write the listed rows.");
    return;
  }
  for (const row of plan.topicUpdates) {
    const { error } = await admin.from("verify_flows").update({ topic: row.toTopic }).eq("id", row.id);
    if (error) throw new Error(error.message);
    console.log(`updated verify_flows ${row.id} (${row.name})`);
  }
  for (const row of plan.unlinkRegions) {
    const { error } = await admin
      .from("knowledge_regions")
      .update({
        verify_flow_id: null,
        description: row.toDescription,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    if (error) throw new Error(error.message);
    console.log(
      `unlinked knowledge_regions ${row.id} (${row.name}) from ${row.verifyFlowId}; kept ${row.keepRegionId}`,
    );
  }
  console.log("Apply finished. No rows deleted.");
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
