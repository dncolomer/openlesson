import {
  createAgentProtocol,
  deleteAgentProtocol,
  generateAgentFlowUnsysSeed,
  getAgentProtocol,
  getAgentProtocolUrl,
  listAgentProtocols,
  updateAgentProtocol,
} from "../agent-flow-management";
import {
  createAgentProtocolLink,
  deleteAgentProtocolLink,
  listAgentProtocolLinks,
  mintProtocolPrepareBoard,
} from "../agent-flow-links";
import {
  createAgentProtocolSetting,
  deleteAgentProtocolSetting,
  getAgentProtocolSetting,
  listAgentProtocolSettings,
  mintProtocolSettingPreview,
  updateAgentProtocolSetting,
  uploadAgentProtocolSettingAsset,
} from "../agent-protocol-settings";
import { getAgentAccount, updateAgentAccount } from "../agent-account";
import { loadKnowledgeRegionCandidate } from "@/lib/regions/knowledge-region-candidate";
import { loadKnowledgeRegionUncertaintyModel } from "@/lib/regions/knowledge-region-unsys";
import {
  createAgentKnowledgeRegion,
  deleteAgentKnowledgeRegion,
  getAgentKnowledgeRegion,
  getAgentKnowledgeRegionJob,
  getAgentKnowledgeRegionRun,
  listAgentKnowledgeRegionOptions,
  listAgentKnowledgeRegions,
  simulateAgentKnowledgeRegion,
  updateAgentKnowledgeRegion,
} from "../agent-knowledge-region-management";
import {
  getAgentProtocolClassReadings,
  getAgentProtocolUncertaintyTree,
  listAgentCatalogProblems,
  listAgentCatalogTags,
  listAgentProtocolVersions,
  prepareAgentProtocol,
  professorTraceFromBody,
  catalogProblemIdFromBody,
} from "../agent-protocol-journey";
import { rejectedProtocolKind } from "@/lib/product-flow";
import { NextResponse } from "next/server";
import { requireToolOrganizationId } from "@/lib/organization/request-organization";
import {
  McpProofOfWorkToolContext,
  evidenceToolResult,
  requireScope,
  stringArg,
} from "./helpers";
import { createSignedLaunch } from "@/lib/signed-launch/create";
import { deletePersonData } from "@/lib/signed-launch/delete-person";
import { parseExternalUserId } from "@/lib/signed-launch/person-identity";
import {
  getAgentProtocolPerson,
  listAgentProtocolPeople,
  listAgentProtocolSimulation,
} from "../agent-protocol-results";
import { pullSignedLaunchResult } from "@/lib/signed-launch/pull";
import {
  createOrgApiKey,
  listOrgApiKeys,
  revokeOrgApiKey,
  updateOrgApiKeyScopes,
} from "../agent-api-keys";

function assertNoRetiredKind(args: Record<string, unknown>) {
  const kind = args.kind ?? args.type ?? args.product;
  if (rejectedProtocolKind(kind)) {
    throw new Error("Only knowledge verification protocols are supported");
  }
}

export async function callMcpProofOfWorkTool(
  name: string,
  args: Record<string, unknown>,
  ctx: McpProofOfWorkToolContext
) {
  const { auth } = ctx;
  const organizationId = await requireToolOrganizationId({ auth, args });

  if (name === "list_catalog_problems") {
    requireScope(auth.scopes, "protocols:read");
    const tags = Array.isArray(args.tags)
      ? args.tags.filter((tag): tag is string => typeof tag === "string")
      : String(args.tags || "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean);
    const problems = await listAgentCatalogProblems({
      organizationId,
      q: typeof args.q === "string" ? args.q : undefined,
      tags,
    });
    return await evidenceToolResult({ problems }, { endpoint: "list_catalog_problems" });
  }

  if (name === "list_catalog_tags") {
    requireScope(auth.scopes, "protocols:read");
    const tags = await listAgentCatalogTags({ organizationId });
    return await evidenceToolResult({ tags }, { endpoint: "list_catalog_tags" });
  }

  if (name === "list_protocols") {
    requireScope(auth.scopes, "protocols:read");
    assertNoRetiredKind(args);
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("No user available to list protocols");
    const protocols = await listAgentProtocols({
      ownerUserId,
      organizationId,
    });
    return await evidenceToolResult({ protocols }, { endpoint: "list_protocols" });
  }

  if (name === "create_protocol") {
    requireScope(auth.scopes, "protocols:write");
    assertNoRetiredKind(args);
    const protocol = await createAgentProtocol(auth, undefined, args, organizationId);
    return await evidenceToolResult({ protocol }, { endpoint: "create_protocol" });
  }

  if (name === "generate_protocol_unsys_seed") {
    requireScope(auth.scopes, "protocols:write");
    const generated = await generateAgentFlowUnsysSeed(args);
    return await evidenceToolResult(generated, { endpoint: "generate_protocol_unsys_seed" });
  }

  if (name === "get_protocol") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await getAgentProtocol(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
    );
    if (!protocol) throw new Error("Protocol not found.");
    return await evidenceToolResult({ protocol }, { endpoint: "get_protocol" });
  }

  if (name === "list_protocol_versions") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId =
      stringArg(args, "protocol_id") || stringArg(args, "activity_id") || stringArg(args, "flow_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await getAgentProtocol(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
    );
    if (!protocol) throw new Error("Protocol not found.");
    const versions = await listAgentProtocolVersions({
      organizationId,
      embeddingsProblemId: protocol.embeddings_problem_id,
    });
    return await evidenceToolResult(
      {
        activity_id: protocol.id,
        protocol_id: protocol.id,
        embeddings_problem_id: protocol.embeddings_problem_id,
        versions,
      },
      { endpoint: "list_protocol_versions" },
    );
  }

  if (name === "get_protocol_url") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const launch = await getAgentProtocolUrl(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
      ctx.origin,
      args,
    );
    if (!launch) throw new Error("Protocol not found.");
    return await evidenceToolResult(launch, { endpoint: "get_protocol_url" });
  }

  if (name === "update_protocol") {
    requireScope(auth.scopes, "protocols:write");
    assertNoRetiredKind(args);
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await updateAgentProtocol(
      auth,
      undefined,
      protocolId,
      args,
      organizationId,
    );
    return await evidenceToolResult({ protocol }, { endpoint: "update_protocol" });
  }

  if (name === "delete_protocol") {
    requireScope(auth.scopes, "protocols:write");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const deleted = await deleteAgentProtocol(auth, protocolId, organizationId);
    return await evidenceToolResult(deleted, { endpoint: "delete_protocol" });
  }

  if (name === "list_protocol_links") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const listed = await listAgentProtocolLinks({
      auth,
      organizationId,
      protocolId,
      origin: ctx.origin,
    });
    return await evidenceToolResult(listed, { endpoint: "list_protocol_links" });
  }

  if (name === "create_protocol_link") {
    requireScope(auth.scopes, "protocols:write");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const created = await createAgentProtocolLink({
      auth,
      organizationId,
      protocolId,
      body: args,
      origin: ctx.origin,
    });
    return await evidenceToolResult(created, { endpoint: "create_protocol_link" });
  }

  if (name === "delete_protocol_link") {
    requireScope(auth.scopes, "protocols:write");
    const protocolId = stringArg(args, "protocol_id");
    const linkId = stringArg(args, "link_id");
    if (!protocolId || !linkId) throw new Error("protocol_id and link_id are required.");
    const deletedLink = await deleteAgentProtocolLink({
      auth,
      organizationId,
      protocolId,
      linkId,
    });
    return await evidenceToolResult(deletedLink, { endpoint: "delete_protocol_link" });
  }

  if (name === "prepare_problem") {
    requireScope(auth.scopes, "protocols:write");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await getAgentProtocol(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
    );
    if (!protocol) throw new Error("Protocol not found.");
    const prepared = await prepareAgentProtocol({
      protocol,
      catalogProblemId: catalogProblemIdFromBody(args),
      professorRaw: professorTraceFromBody(args),
      draftOnly: args.draft_only === true || args.draftOnly === true,
      correction: args.correction === true,
    });
    return await evidenceToolResult(
      { protocol_id: protocol.id, prepare_problem: prepared },
      { endpoint: "prepare_problem" },
    );
  }

  if (name === "get_protocol_uncertainty_tree") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await getAgentProtocol(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
    );
    if (!protocol) throw new Error("Protocol not found.");
    const tree = await getAgentProtocolUncertaintyTree({ protocol });
    return await evidenceToolResult(tree, { endpoint: "get_protocol_uncertainty_tree" });
  }

  if (name === "get_protocol_class_readings") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const protocol = await getAgentProtocol(
      undefined,
      protocolId,
      String(auth.user_id || ""),
      organizationId,
    );
    if (!protocol) throw new Error("Protocol not found.");
    const readings = await getAgentProtocolClassReadings({
      protocol,
      ownerUserId: String(auth.user_id || ""),
      organizationId,
    });
    return await evidenceToolResult(readings, { endpoint: "get_protocol_class_readings" });
  }

  if (name === "list_protocol_people") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId =
      stringArg(args, "protocol_id") || stringArg(args, "activity_id") || stringArg(args, "flow_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const listed = await listAgentProtocolPeople({
      organizationId,
      protocolId,
      ownerUserId: String(auth.user_id || ""),
    });
    if (!listed.ok) throw new Error(listed.message);
    return await evidenceToolResult(listed.body, { endpoint: "list_protocol_people" });
  }

  if (name === "get_protocol_person") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId =
      stringArg(args, "protocol_id") || stringArg(args, "activity_id") || stringArg(args, "flow_id");
    const externalUserId = stringArg(args, "external_user_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    if (!externalUserId) throw new Error("external_user_id is required.");
    const listed = await getAgentProtocolPerson({
      organizationId,
      protocolId,
      externalUserId,
      ownerUserId: String(auth.user_id || ""),
      version: args.version,
    });
    if (!listed.ok) throw new Error(listed.message);
    return await evidenceToolResult(listed.body, { endpoint: "get_protocol_person" });
  }

  if (name === "get_protocol_simulation") {
    requireScope(auth.scopes, "protocols:read");
    const protocolId =
      stringArg(args, "protocol_id") || stringArg(args, "activity_id") || stringArg(args, "flow_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const listed = await listAgentProtocolSimulation({
      organizationId,
      protocolId,
      ownerUserId: String(auth.user_id || ""),
    });
    if (!listed.ok) throw new Error(listed.message);
    return await evidenceToolResult(listed.body, { endpoint: "get_protocol_simulation" });
  }

  if (name === "prepare_protocol_board") {
    requireScope(auth.scopes, "protocols:write");
    const protocolId = stringArg(args, "protocol_id");
    if (!protocolId) throw new Error("protocol_id is required.");
    const minted = await mintProtocolPrepareBoard({
      origin: ctx.origin,
      auth,
      organizationId,
      protocolId,
      body: args,
    });
    return await evidenceToolResult(minted, { endpoint: "prepare_protocol_board" });
  }

  if (name === "list_protocol_settings") {
    requireScope(auth.scopes, "org:read");
    const listed = await listAgentProtocolSettings(organizationId);
    return await evidenceToolResult(listed, { endpoint: "list_protocol_settings" });
  }

  if (name === "create_protocol_setting") {
    requireScope(auth.scopes, "org:write");
    const created = await createAgentProtocolSetting(organizationId, args);
    return await evidenceToolResult(created, { endpoint: "create_protocol_setting" });
  }

  if (name === "get_protocol_setting") {
    requireScope(auth.scopes, "org:read");
    const id = stringArg(args, "id");
    if (!id) throw new Error("id is required.");
    const setting = await getAgentProtocolSetting(organizationId, id);
    return await evidenceToolResult(setting, { endpoint: "get_protocol_setting" });
  }

  if (name === "update_protocol_setting") {
    requireScope(auth.scopes, "org:write");
    const id = stringArg(args, "id");
    if (!id) throw new Error("id is required.");
    const updated = await updateAgentProtocolSetting(organizationId, id, args);
    return await evidenceToolResult(updated, { endpoint: "update_protocol_setting" });
  }

  if (name === "delete_protocol_setting") {
    requireScope(auth.scopes, "org:write");
    const id = stringArg(args, "id");
    if (!id) throw new Error("id is required.");
    const deletedSetting = await deleteAgentProtocolSetting(organizationId, id);
    return await evidenceToolResult(deletedSetting, { endpoint: "delete_protocol_setting" });
  }

  if (name === "upload_protocol_setting_asset") {
    requireScope(auth.scopes, "org:write");
    const id = stringArg(args, "id");
    if (!id) throw new Error("id is required.");
    const uploaded = await uploadAgentProtocolSettingAsset({
      organizationId,
      id,
      body: args,
    });
    return await evidenceToolResult(uploaded, { endpoint: "upload_protocol_setting_asset" });
  }

  if (name === "get_account") {
    requireScope(auth.scopes, "org:read");
    const account = await getAgentAccount(organizationId);
    return await evidenceToolResult(account, { endpoint: "get_account" });
  }

  if (name === "update_account") {
    requireScope(auth.scopes, "org:write");
    const updated = await updateAgentAccount(organizationId, args);
    return await evidenceToolResult(updated, { endpoint: "update_account" });
  }

  if (name === "preview_protocol_setting") {
    requireScope(auth.scopes, "org:write");
    const id = stringArg(args, "id");
    if (!id) throw new Error("id is required.");
    const preview = await mintProtocolSettingPreview({
      origin: ctx.origin,
      auth,
      organizationId,
      id,
      body: args,
    });
    return await evidenceToolResult(preview, { endpoint: "preview_protocol_setting" });
  }

  if (name === "list_knowledge_regions") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledge_regions = await listAgentKnowledgeRegions(ownerUserId, organizationId);
    return await evidenceToolResult({ knowledge_regions }, { endpoint: "list_knowledge_regions" });
  }

  if (name === "get_knowledge_region_options") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const options = await listAgentKnowledgeRegionOptions(ownerUserId, organizationId);
    return await evidenceToolResult(options, { endpoint: "get_knowledge_region_options" });
  }

  if (name === "create_knowledge_region") {
    requireScope(auth.scopes, "knowledge-regions:write");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const created = await createAgentKnowledgeRegion(ownerUserId, args, organizationId);
    const payload = created.kind === "job" ? created.job : created;
    return await evidenceToolResult(payload, { endpoint: "create_knowledge_region" });
  }

  if (name === "get_knowledge_region") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    if (!knowledgeRegionId) throw new Error("knowledge_region_id is required.");
    const loaded = await getAgentKnowledgeRegion(
      ownerUserId,
      knowledgeRegionId,
      organizationId,
    );
    if (!loaded) throw new Error("Knowledge region not found.");
    return await evidenceToolResult(loaded, { endpoint: "get_knowledge_region" });
  }

  if (name === "update_knowledge_region") {
    requireScope(auth.scopes, "knowledge-regions:write");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    if (!knowledgeRegionId) throw new Error("knowledge_region_id is required.");
    const knowledge_region = await updateAgentKnowledgeRegion(
      ownerUserId,
      knowledgeRegionId,
      args,
      organizationId,
    );
    return await evidenceToolResult({ knowledge_region }, { endpoint: "update_knowledge_region" });
  }

  if (name === "delete_knowledge_region") {
    requireScope(auth.scopes, "knowledge-regions:write");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    if (!knowledgeRegionId) throw new Error("knowledge_region_id is required.");
    const deleted = await deleteAgentKnowledgeRegion(
      ownerUserId,
      knowledgeRegionId,
      organizationId,
    );
    return await evidenceToolResult(deleted, { endpoint: "delete_knowledge_region" });
  }

  if (name === "simulate_knowledge_region") {
    requireScope(auth.scopes, "knowledge-regions:write");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    if (!knowledgeRegionId) throw new Error("knowledge_region_id is required.");
    const created = await simulateAgentKnowledgeRegion(
      ownerUserId,
      knowledgeRegionId,
      args,
      organizationId,
    );
    const payload = created.kind === "job" ? created.job : created;
    return await evidenceToolResult(payload, { endpoint: "simulate_knowledge_region" });
  }

  if (name === "get_knowledge_region_job") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const jobId = stringArg(args, "job_id");
    if (!jobId) throw new Error("job_id is required.");
    const job = await getAgentKnowledgeRegionJob(ownerUserId, jobId, organizationId);
    if (!job) throw new Error("Job not found.");
    return await evidenceToolResult(job, { endpoint: "get_knowledge_region_job" });
  }

  if (name === "get_knowledge_region_run") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    const runId = stringArg(args, "run_id");
    if (!knowledgeRegionId || !runId) {
      throw new Error("knowledge_region_id and run_id are required.");
    }
    const payload = await getAgentKnowledgeRegionRun({
      ownerUserId,
      knowledgeRegionId,
      runId,
      organizationId,
    });
    return await evidenceToolResult(payload, { endpoint: "get_knowledge_region_run" });
  }

  if (name === "get_knowledge_region_candidate") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    const candidateId = stringArg(args, "candidate_id");
    if (!knowledgeRegionId || !candidateId) {
      throw new Error("knowledge_region_id and candidate_id are required.");
    }
    const loaded = await loadKnowledgeRegionCandidate({
      ownerUserId,
      knowledgeRegionId,
      candidateId,
      space: args.space,
      organizationId,
    });
    if (!loaded.ok) throw new Error(loaded.message);
    return await evidenceToolResult(loaded.payload, { endpoint: "get_knowledge_region_candidate" });
  }

  if (name === "get_knowledge_region_uncertainty_model") {
    requireScope(auth.scopes, "knowledge-regions:read");
    const ownerUserId = String(auth.user_id || "").trim();
    if (!ownerUserId) throw new Error("Not authenticated");
    const knowledgeRegionId = stringArg(args, "knowledge_region_id");
    const candidateId = stringArg(args, "candidate_id");
    if (!knowledgeRegionId || !candidateId) {
      throw new Error("knowledge_region_id and candidate_id are required.");
    }
    const loaded = await loadKnowledgeRegionUncertaintyModel({
      ownerUserId,
      knowledgeRegionId,
      candidateId,
      runId: stringArg(args, "run_id") || stringArg(args, "runId"),
      organizationId,
    });
    if (!loaded.ok) throw new Error(loaded.message);
    return await evidenceToolResult(loaded.payload, {
      endpoint: "get_knowledge_region_uncertainty_model",
    });
  }

  if (name === "list_activity_commands") {
    requireScope(auth.scopes, "activities:read");
    const protocolId = stringArg(args, "protocol_id") || stringArg(args, "activity_id");
    if (!protocolId) throw new Error("protocol_id is required");
    const ownerUserId = String(auth.user_id || "").trim();
    const protocol = await getAgentProtocol(undefined, protocolId, ownerUserId, organizationId);
    if (!protocol) throw new Error("Activity not found");
    return await evidenceToolResult(
      {
        activity_id: protocol.id,
        protocol_id: protocol.id,
        commands: protocol.commands,
      },
      { endpoint: "list_activity_commands" },
    );
  }

  if (name === "create_launch") {
    requireScope(auth.scopes, "launches:write");
    const created = await createSignedLaunch({
      organizationId,
      origin: ctx.origin,
      body: args,
    });
    if (!created.ok) throw new Error(created.message);
    return await evidenceToolResult({ launch: created.launch }, { endpoint: "create_launch" });
  }

  if (name === "get_launch_result") {
    requireScope(auth.scopes, "launches:read");
    const pulled = await pullSignedLaunchResult({ organizationId, query: args });
    if (!pulled.ok) throw new Error(pulled.message);
    return await evidenceToolResult(
      { result: pulled.result, runs: pulled.runs },
      { endpoint: "get_launch_result" },
    );
  }

  if (name === "delete_person") {
    requireScope(auth.scopes, "launches:write");
    const externalUserId = parseExternalUserId(args);
    if (!externalUserId) throw new Error("external_user_id is required");
    const deleted = await deletePersonData({ organizationId, externalUserId });
    return await evidenceToolResult(deleted, { endpoint: "delete_person" });
  }

  if (name === "list_api_keys") {
    requireScope(auth.scopes, "org:write");
    const listed = await listOrgApiKeys(organizationId);
    if (listed instanceof NextResponse) throw new Error("Could not list API keys");
    return await evidenceToolResult(listed, { endpoint: "list_api_keys" });
  }

  if (name === "create_api_key") {
    requireScope(auth.scopes, "org:write");
    const created = await createOrgApiKey({ auth, organizationId, body: args });
    if (created instanceof NextResponse) throw new Error("Could not create API key");
    return await evidenceToolResult(created, { endpoint: "create_api_key" });
  }

  if (name === "revoke_api_key") {
    requireScope(auth.scopes, "org:write");
    const keyId = stringArg(args, "id");
    if (!keyId) throw new Error("id is required");
    const revoked = await revokeOrgApiKey({ organizationId, keyId });
    if (revoked instanceof NextResponse) throw new Error("Could not revoke API key");
    return await evidenceToolResult(revoked, { endpoint: "revoke_api_key" });
  }

  if (name === "update_api_key_scopes") {
    requireScope(auth.scopes, "org:write");
    const keyId = stringArg(args, "id");
    if (!keyId) throw new Error("id is required");
    const updated = await updateOrgApiKeyScopes({ organizationId, keyId, body: args });
    if (updated instanceof NextResponse) throw new Error("Could not update API key scopes");
    return await evidenceToolResult(updated, { endpoint: "update_api_key_scopes" });
  }

  throw new Error(`Unknown tool: ${name}`);
}
