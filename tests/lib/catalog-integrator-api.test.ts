import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { presentAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import {
  listAgentCatalogProblems,
  listAgentCatalogTags,
  listAgentProtocolVersions,
} from "@/lib/pow-api/agent-protocol-journey";
import { filterRunsByProblemVersion } from "@/lib/pow-api/agent-protocol-results";
import { prepareProblem } from "@/lib/prepare-problem";
import {
  flowHasPublishedProblemVersion,
  parseProblemVersion,
  parseResultsVersionFilter,
  UNPUBLISHED_LEARNER_LAUNCH_MESSAGE,
} from "@/lib/problems/session-pin";
import {
  claimPublicIdentity,
  getVerificationFlowById,
  resetVerificationFlowRepository,
  runVerificationCommand,
} from "@/lib/protocols/verification-flow-repository";
import { launchReturnWithActivity } from "@/lib/signed-launch/partner-return";
import { signedLaunchAuthorReturnUrl } from "@/lib/signed-launch/result";
import type { LtiLaunchSession } from "@/lib/lti/session";
import type { ProtocolActivityRun } from "@/lib/pow-api/agent-protocol-results";

const ROOT = join(__dirname, "../..");

function read(path: string) {
  return readFileSync(join(ROOT, path), "utf8");
}

function sampleRun(version: number | null): ProtocolActivityRun {
  return {
    run_id: "run",
    embedding_id: "emb",
    activity_id: "act",
    public_token: "pub",
    external_user_id: "u",
    identity: "id",
    origin: "human",
    path_alignment: 80,
    feedback_text: "On track.",
    created_at: "2026-12-30T00:00:00.000Z",
    activity_revision: 1,
    problem_version: version,
  };
}

describe("catalog integrator API gaps", () => {
  it("draft_only on a linked activity saves a catalog draft without publishing", async () => {
    resetVerificationFlowRepository();
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-int",
      organizationId: "org-int",
      name: "Linked",
      topic: "A unique linked statement for draft-only.",
      publicToken: "int-token-1",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const published = await prepareProblem({ flow: created.flow });
    expect(published.status).toBe("ready");
    const live = await getVerificationFlowById(created.flow.id);
    expect(live?.embeddingsProblemVersion).toBe(1);
    const liveTags = [...(live?.embeddingsTags ?? [])];

    const drafted = await prepareProblem({
      flow: { ...live!, name: "Linked (draft)", embeddingsTags: ["draft-tag"] },
      draftOnly: true,
    });
    expect(drafted.status).toBe("ready");
    const afterDraft = await getVerificationFlowById(created.flow.id);
    expect(afterDraft?.embeddingsProblemVersion).toBe(1);
    expect(afterDraft?.embeddingsTags).toEqual(liveTags);
    expect(afterDraft?.name).toBe("Linked");

    const republished = await prepareProblem({
      flow: { ...afterDraft!, name: "Linked (live)", embeddingsTags: ["bayes"] },
      correction: true,
    });
    expect(republished.status).toBe("ready");
    const afterPublish = await getVerificationFlowById(created.flow.id);
    expect(afterPublish?.embeddingsProblemVersion).toBe(1);
    expect(afterPublish?.embeddingsTags).toContain("bayes");
  });

  it("tag changes on republish reach the published version and bump a new version without correction", async () => {
    resetVerificationFlowRepository();
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-int",
      organizationId: "org-int",
      name: "Tags",
      topic: "A unique tags statement for republish.",
      publicToken: "int-token-2",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    await prepareProblem({ flow: created.flow, draftOnly: false });
    const live = await getVerificationFlowById(created.flow.id);
    const next = await prepareProblem({
      flow: { ...live!, embeddingsTags: ["tree"] },
    });
    expect(next.status).toBe("ready");
    const after = await getVerificationFlowById(created.flow.id);
    expect(after?.embeddingsProblemVersion).toBe(2);
    expect(after?.embeddingsTags).toEqual(["tree"]);
  });

  it("returns empty catalog search results instead of an unfiltered fallback", async () => {
    const empty = await listAgentCatalogProblems({ tags: ["no-such-tag-xyz"], q: "zzzz-no-match" });
    expect(empty).toEqual([]);
    const tags = await listAgentCatalogTags();
    expect(tags.some((row) => row.tag === "bayes")).toBe(true);
  });

  it("lists published versions with number, published_at, and content hash", async () => {
    const versions = await listAgentProtocolVersions({
      embeddingsProblemId: "rprob_stub_ready",
    });
    expect(versions[0]).toMatchObject({
      version: 1,
      content_hash: "h1",
    });
    expect(versions[0]?.published_at == null || typeof versions[0]?.published_at === "string").toBe(
      true,
    );
  });

  it("refuses learner start when a catalog problem has no published version", async () => {
    expect(
      flowHasPublishedProblemVersion({
        embeddingsProblemId: "prb_1",
        embeddingsProblemVersion: null,
      }),
    ).toBe(false);
    expect(flowHasPublishedProblemVersion({ embeddingsProblemId: null })).toBe(true);
    expect(parseProblemVersion(0)).toBeNull();
    expect(
      presentAgentProtocol({
        id: "p",
        name: "n",
        topic: "t",
        questions: [],
        actionCatalog: 4,
        publicToken: "tok",
        createdAt: "2026-12-30T00:00:00.000Z",
        updatedAt: "2026-12-30T00:00:00.000Z",
        embeddingsProblemId: "prb_1",
        embeddingsProblemVersion: 0,
      }).embeddings_problem_version,
    ).toBeNull();

    resetVerificationFlowRepository();
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-int",
      organizationId: "org-int",
      name: "Unpublished",
      topic: "Draft only challenge.",
      publicToken: "int-unpub",
      embeddingsProblemId: "prb_unpub",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const claimed = await claimPublicIdentity("int-unpub", "learner-1");
    expect(claimed.ok).toBe(false);
    if (claimed.ok) return;
    expect(claimed.reason).toBe("unpublished");
    expect(claimed.message).toBe(UNPUBLISHED_LEARNER_LAUNCH_MESSAGE);
  });

  it("filters results by problem_version and keeps omit-all as the default", () => {
    expect(parseResultsVersionFilter(undefined)).toEqual({ kind: "all" });
    expect(parseResultsVersionFilter("latest")).toEqual({ kind: "latest" });
    expect(parseResultsVersionFilter("2")).toEqual({ kind: "exact", version: 2 });
    const runs = [sampleRun(2), sampleRun(1), sampleRun(null)];
    expect(filterRunsByProblemVersion(runs, { kind: "all" }, 2)).toHaveLength(3);
    expect(filterRunsByProblemVersion(runs, { kind: "latest" }, 2).map((row) => row.problem_version)).toEqual([
      2,
    ]);
    expect(filterRunsByProblemVersion(runs, { kind: "exact", version: 1 }, 2).map((row) => row.problem_version)).toEqual(
      [1],
    );
  });

  it("appends activity_id and version on the author Back URL", () => {
    expect(
      launchReturnWithActivity({
        target: { url: "https://app.example/jobs/88", label: "PROVEN" },
        activityId: "act-1",
        version: 3,
      }),
    ).toEqual({
      url: "https://app.example/jobs/88?activity_id=act-1&version=3",
      label: "PROVEN",
    });
    const session = {
      signedLaunch: {
        role: "author",
        returnUrl: "https://app.example/back",
        activityId: "act-1",
        externalContextId: "job_88",
        externalUserId: "recruiter_21",
      },
    } as unknown as LtiLaunchSession;
    const url = signedLaunchAuthorReturnUrl(session, { id: "act-1", publicToken: "pub", version: 2 });
    expect(url).toContain("activity_id=act-1");
    expect(url).toContain("version=2");
  });

  it("wires draft_only, correction, tags, versions, and unpublished launch in the public surface", () => {
    expect(read("lib/pow-api/agent-flow-management.ts")).toContain("draft_only");
    expect(read("lib/pow-api/agent-flow-management.ts")).toContain("correction");
    expect(read("lib/prepare-problem.ts")).toContain("putFlowcfgProblemDraft");
    expect(read("lib/prepare-problem.ts")).toContain("publishFlowcfgProblem");
    expect(read("lib/lti/deep-link-select.ts")).toContain("correction: input.fields.correction === \"1\"");
    expect(read("lib/api/agent-api-paths.ts")).toContain("CATALOG_TAGS_API_PATH");
    expect(read("lib/api/agent-api-paths.ts")).toContain("PROTOCOL_VERSIONS_API_PATH");
    expect(read("lib/signed-launch/consume.ts")).toContain("UNPUBLISHED_LEARNER_LAUNCH_MESSAGE");
    expect(read("app/lti/launch/route.ts")).toContain("UNPUBLISHED_LEARNER_LAUNCH_MESSAGE");
    expect(read("lib/activity-editor/ready-view.tsx")).toContain("launchReturnWithActivity");
    expect(read("docs/integrations/non-lti/SKILL.md")).toContain("version");
    expect(read("docs/PROOF_OF_WORK_API.md")).toContain("list_catalog_tags");
    expect(read("docs/PROOF_OF_WORK_API.md")).toContain("list_protocol_versions");
  });
});
