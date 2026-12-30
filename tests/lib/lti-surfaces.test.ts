import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { encodeLaunchCookie, decodeLaunchCookie } from "@/lib/lti/cookie";
import { resetLtiStore, upsertLtiPlatform, findLtiPlatform } from "@/lib/lti/store";

const ROOT = join(__dirname, "../..");

function read(path: string) {
  return readFileSync(join(ROOT, path), "utf8");
}

describe("lti surfaces", () => {
  it("exposes Brightspace Register Tool routes", () => {
    expect(existsSync(join(ROOT, "app/lti/login/route.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "app/lti/launch/route.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "app/lti/jwks/route.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "app/lti/deep-link/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "supabase/archive/migrations-pre-20261128/20261121180000_lti_advantage.sql"))).toBe(
      true,
    );
    expect(read("app/lti/login/route.ts")).toContain("parseLoginInitiation");
    expect(read("app/lti/launch/route.ts")).toContain("verifyLtiIdToken");
    expect(existsSync(join(ROOT, "components/dashboard/dashboard-integrations-tab.tsx"))).toBe(
      false,
    );
    expect(existsSync(join(ROOT, "components/lti/dashboard-lms-card.tsx"))).toBe(false);
    expect(read("components/VerificationFlowRunner.tsx")).toContain("ltiLearnerForPublicToken");
    expect(read("components/VerificationFlowRunner.tsx")).toContain("learnerDisplayName");
    expect(read("lib/lti/auto-claim.ts")).toContain("displayName");
    expect(read("app/lti/regions/[id]/page.tsx")).toContain('redirect("/lti/deep-link")');
    expect(read("app/lti/regions/[id]/page.tsx")).not.toContain("KnowledgeRegionPage");
    expect(read("app/lti/regions/new/page.tsx")).toContain('redirect("/lti/deep-link")');
    expect(read("app/lti/regions/new/page.tsx")).not.toContain("RegionSimulationSetup");
    expect(read("app/regions/[id]/page.tsx")).toContain('redirect("/")');
    expect(read("app/regions/new/page.tsx")).toContain('redirect("/")');
    expect(read("next.config.ts")).toContain('source: "/lti/regions/:path*"');
    expect(read("next.config.ts")).toContain('destination: "/lti/deep-link"');
    expect(read("next.config.ts")).not.toContain('destination: "/regions/:path*"');
    expect(read("app/api/lti/knowledge-regions/[id]/route.ts")).toContain(
      "ltiRosterNamesForIdentities",
    );
    expect(read("app/api/lti/knowledge-regions/[id]/route.ts")).toContain("rosterNames");
    expect(read("app/lti/deep-link/page.tsx")).toContain("readLtiLaunchSession");
    expect(read("app/lti/deep-link/page.tsx")).toContain("LtiDeepLinkIntro");
    expect(existsSync(join(ROOT, "app/lti/deep-link/editor/page.tsx"))).toBe(true);
    expect(read("app/lti/deep-link/editor/page.tsx")).toContain("verifyDeepLinkHandoffToken");
    expect(read("app/api/lti/deep-link/route.ts")).toContain("resolveDeepLinkSelection");
    expect(read("lib/lti/deep-link-select.ts")).toContain("create_protocol");
    expect(read("lib/lti/deep-link-select.ts")).toContain("createLtiAuthoredProtocol");
    expect(read("lib/lti/deep-link-select.ts")).toContain("prepareProblem");
    expect(read("lib/lti/deep-link-select.ts")).toContain("catalog_problem");
    expect(read("lib/lti/deep-link-select.ts")).not.toContain("ensureProtocolUnsysModelSeed");
    expect(read("lib/lti/deep-link-select.ts")).not.toContain("enqueueRegionSimulation");
    expect(read("lib/lti/deep-link-select.ts")).toContain("createFlowLink");
    expect(read("lib/lti/deep-link-select.ts")).toContain("ensureLtiActivityClassMap");
    expect(read("lib/lti/activity-class-map-persist.ts")).toContain("ensureLtiActivityClassMap");
    expect(read("lib/lti/activity-class-map.ts")).not.toContain("@/lib/supabase/admin");
    expect(read("lib/lti/activity-results-load.ts")).toContain("storedReadingsBySessionEmbeddingId");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain(
      "data-lti-deep-link-create-problem",
    );
    expect(read("components/lti/lti-deep-link-picker.tsx")).toContain("ActivityEditor");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("Open the editor");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("data-lti-deep-link-iframe");
    expect(read("components/lti/lti-deep-link-intro.tsx")).not.toContain("OrganizationBrandingSettings");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("https://www.uncertain.systems");
    expect(read("app/lti-theme.css")).toContain("[data-lti-shell]:has([data-lti-deep-link-iframe])");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("data-lti-deep-link-about");
    expect(read("components/lti/lti-deep-link-intro.tsx")).toContain("data-lti-professor-journey");
    expect(read("lib/lti/deep-link-select.ts")).not.toContain("knowledge region");
    expect(read("lib/lti/deep-link.ts")).not.toContain("create_region");
    expect(read("lib/lti/resource-link.ts")).not.toContain("create_region");
    expect(read("app/api/lti/deep-link/handoff/route.ts")).toContain("signDeepLinkHandoffToken");
    expect(read("app/api/lti/catalog/route.ts")).toContain("readLtiInstructorSession");
    expect(read("lib/lti/request-session.ts")).toContain("handoffTokenFromRequest");
    expect(read("lib/lti/request-session.ts")).toContain("verifyDeepLinkHandoffToken");
    expect(read("app/lti/layout.tsx")).toContain("LtiThemeShell");
    expect(read("app/lti-theme.css")).toContain("prefers-color-scheme");
    expect(read("app/lti-theme.css")).toContain("[data-knowledge-region-details] h1");
    expect(read("app/lti-theme.css")).toContain("[data-lti-start]");
    expect(read("app/lti-theme.css")).toContain("html:has([data-lti-shell]) body");
    expect(read("components/VerificationFlowRunner.tsx")).toContain('"data-lti-start"');
    expect(read("components/VerificationFlowRunner.tsx")).toContain("restrictBuiltinCatalog={lti}");
    expect(read("app/api/lti/catalog/route.ts")).toContain("catalogProtocolsForOrganization");
    expect(read("app/api/lti/catalog/route.ts")).toContain("listReadyFlowcfgCatalogProblems");
    expect(read("app/api/lti/catalog/route.ts")).toContain("catalogProblems");
    expect(read("app/api/lti/catalog/route.ts")).not.toContain("catalogRegionsForOrganization");
    expect(read("app/api/lti/catalog/route.ts")).not.toContain("knowledge_regions");
    expect(existsSync(join(ROOT, "app/api/lti/catalog/problems/[id]/uncertainty-tree/route.ts"))).toBe(
      true,
    );
    expect(read("app/api/lti/catalog/problems/[id]/uncertainty-tree/route.ts")).toContain(
      "getFlowcfgProblemUncertaintyTree",
    );
    expect(read("app/api/lti/catalog/problems/[id]/uncertainty-tree/route.ts")).not.toContain(
      "export async function POST",
    );
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("UncertaintyTreePanel");
    expect(read("components/activity-editor/activity-editor.tsx")).not.toContain("LtiClassMapPanel");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("data-activity-wizard");
    expect(read("components/uncertainty-tree/uncertainty-tree-view.tsx")).toContain(
      "data-uncertainty-tree-readonly",
    );
    expect(read("components/uncertainty-tree/uncertainty-tree-flow.tsx")).toContain(
      "nodesDraggable={false}",
    );
    expect(read("app/api/lti/region-simulation/route.ts")).toContain("contentInLaunchOrganization");
    expect(read("app/api/lti/region-simulation/route.ts")).toContain(
      "organizationId: auth.session.organizationId",
    );
    expect(read("app/api/lti/knowledge-regions/[id]/route.ts")).toContain("regionInLaunchOrganization");
    expect(read("lib/lti/activity-results-load.ts")).toContain("protocolInLaunchOrganization");
    expect(read("app/lti/launch/route.ts")).toContain("launch.theme");
    expect(read("app/lti/launch/route.ts")).toContain("ltiPostLaunchPath");
    expect(read("app/lti/launch/route.ts")).not.toContain("regionPathForSession");
    expect(read("app/lti/launch/route.ts")).not.toContain("knowledge region");
    expect(read("lib/lti/session.ts")).toContain("ltiPostLaunchPath");
    expect(read("lib/lti/session.ts")).not.toContain("create_region");
    expect(existsSync(join(ROOT, "app/launch/[token]/route.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "app/api/v3/launches/route.ts"))).toBe(true);
    expect(read("app/launch/[token]/route.ts")).toContain("consumeSignedLaunch");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("LaunchReturnButton");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("return_url");
    expect(read("components/activity-editor/activity-editor.tsx")).toContain("summary_url");
    expect(read("app/api/lti/deep-link/handoff/complete/route.ts")).toContain("summary_url");
    expect(existsSync(join(ROOT, "app/author/[draft]/ready/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "app/editor/[draft]/ready/page.tsx"))).toBe(true);
    expect(read("components/VerificationFlowRunner.tsx")).toContain("redirect_url");
    expect(existsSync(join(ROOT, "app/lti/results/[token]/page.tsx"))).toBe(true);
    expect(existsSync(join(ROOT, "app/results/layout.tsx"))).toBe(true);
    expect(read("app/results/layout.tsx")).toContain("LtiThemeShell");
    expect(read("app/lti/layout.tsx")).toContain("audienceFromSession");
    expect(read("lib/lti/activity-results-load.ts")).toContain("storedReadingsBySessionEmbeddingId");
    expect(read("lib/lti/activity-results-load.ts")).not.toContain("knowledge_regions");
    expect(read("components/lti/lti-activity-results.tsx")).toContain("data-lti-teacher-results");
    expect(read("components/product-flow/knowledge-region-page.tsx")).toContain('chrome?: "app" | "standalone" | "figure"');
  });

  it("round-trips the launch cookie and memory platform store", async () => {
    const token = await encodeLaunchCookie({
      launchId: "l1",
      platformId: "p1",
      organizationId: "o1",
      issuer: "https://school.brightspace.com",
      clientId: "cid",
      sub: "user-9",
      identity: "lti:https://school.brightspace.com:user-9",
      displayName: "Ada",
      email: "ada@school.edu",
      instructor: false,
      contextId: "c1",
      deploymentId: "d1",
      resourceLinkId: "rl",
      flowToken: "tok",
      flowKind: "verification",
      theme: "light",
    });
    const session = await decodeLaunchCookie(token);
    expect(session?.identity).toBe("lti:https://school.brightspace.com:user-9");
    expect(session?.flowToken).toBe("tok");
    expect(session?.theme).toBe("light");

    resetLtiStore("memory");
    await upsertLtiPlatform({
      organizationId: "o1",
      issuer: "https://school.brightspace.com",
      clientId: "cid",
      authLoginUrl: "https://school.brightspace.com/lti/authenticate",
      authTokenUrl: "https://auth.brightspace.com/core/connect/token",
      keysetUrl: "https://school.brightspace.com/d2l/.well-known/jwks",
      deploymentIds: ["d1"],
    });
    const found = await findLtiPlatform({
      issuer: "https://school.brightspace.com",
      clientId: "cid",
    });
    expect(found?.deploymentIds).toEqual(["d1"]);
  });
});
