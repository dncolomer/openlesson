import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiDeepLinkIntro } from "@/components/lti/lti-deep-link-intro";
import { LTI_MESSAGE_DEEP_LINKING, LTI_MESSAGE_SUBMISSION_REVIEW } from "@/lib/lti/claims";
import { deepLinkContentItem } from "@/lib/lti/deep-link";
import {
  PROFESSOR_JOURNEY_INTRO,
  PROFESSOR_JOURNEY_STEPS,
} from "@/lib/lti/professor-journey";
import { ltiResourceTarget } from "@/lib/lti/resource-link";
import {
  ltiPostLaunchPath,
  type LtiLaunchSession,
} from "@/lib/lti/session";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(path: string) {
  return readFileSync(join(ROOT, path), "utf8");
}

const MOODLE = "https://moodle.example.edu";
const CANVAS = "https://canvas.instructure.com";

function session(partial: Partial<LtiLaunchSession>): LtiLaunchSession {
  return {
    launchId: "l1",
    platformId: "p1",
    organizationId: "org-1",
    issuer: MOODLE,
    clientId: "cid",
    sub: "user-9",
    identity: `lti:${MOODLE}:user-9`,
    displayName: "Ada",
    email: "ada@school.edu",
    instructor: false,
    contextId: "c1",
    deploymentId: "d1",
    resourceLinkId: "rl",
    flowToken: "flow-tok",
    flowKind: "verification",
    ...partial,
  };
}

describe("professor journey in Moodle and Canvas LMS", () => {
  it("names the six steps a professor should find in place", () => {
    expect(PROFESSOR_JOURNEY_STEPS.map((step) => step.id)).toEqual([
      "add-activity",
      "pick-or-create",
      "get-ready",
      "tree",
      "students",
      "class-view",
    ]);
    expect(PROFESSOR_JOURNEY_INTRO).toContain("Moodle and Canvas LMS");
    const copy = `${PROFESSOR_JOURNEY_INTRO} ${PROFESSOR_JOURNEY_STEPS.map((step) => `${step.title} ${step.body}`).join(" ")}`;
    expect(copy).toContain("Add activity");
    expect(copy).toContain("Pick or create a catalog problem");
    expect(copy).toContain("Get the problem ready");
    expect(copy).toContain("Read-only uncertainty tree");
    expect(copy).toContain("Students work on the canvas");
    expect(copy).toContain("Class view");
    expect(copy).toContain("distance to the reference embeddings");
    expect(copy).toContain("Uncertainty reduction");
    expect(copy).toContain("Skills");
    expect(copy).toContain("AI use");
    expect(copy).not.toMatch(/openlesson/i);
    expect(copy).not.toMatch(BANNED);
    expect(copy).not.toContain("\u2014");
    expect(copy).not.toContain("knowledge region");
    expect(copy).not.toMatch(/\bcluster/i);
  });

  it("uses the same launch landings for Moodle and Canvas LMS", () => {
    for (const issuer of [MOODLE, CANVAS]) {
      expect(
        ltiPostLaunchPath(session({ issuer, instructor: true, messageType: LTI_MESSAGE_DEEP_LINKING })),
      ).toBe("/lti/deep-link");
      expect(ltiPostLaunchPath(session({ issuer, instructor: true }))).toBe("/lti/results/flow-tok");
      expect(ltiPostLaunchPath(session({ issuer, instructor: false }))).toBe("/a/flow-tok?lti=1");
      expect(
        ltiPostLaunchPath(
          session({
            issuer,
            instructor: false,
            messageType: LTI_MESSAGE_SUBMISSION_REVIEW,
          }),
        ),
      ).toBe("/lti/results/flow-tok");
      expect(ltiPostLaunchPath(session({ issuer, instructor: true, flowToken: "" }))).toBe(
        "/lti/deep-link",
      );
      expect(ltiPostLaunchPath(session({ issuer, instructor: false, flowToken: "" }))).toBeNull();
    }
  });

  it("never treats a knowledge-region custom claim as a launch target", () => {
    expect(ltiResourceTarget({ custom: { region_id: "reg-1" } })).toBeNull();
    expect(ltiResourceTarget({ custom: { action: "create_region" } })).toBeNull();
    const item = deepLinkContentItem("https://uncertain.systems", {
      type: "protocol",
      id: "f1",
      name: "Ohm",
      publicToken: "tok",
    });
    expect(item.custom).toEqual({ flow_token: "tok" });
    expect(JSON.stringify(item)).not.toContain("region_id");
    expect(JSON.stringify(item)).not.toContain("create_region");
  });

  it("lists the journey on the LMS add-activity screen", () => {
    const html = renderToStaticMarkup(createElement(LtiDeepLinkIntro));
    expect(html).toContain("data-lti-professor-journey");
    expect(html).toContain("data-lti-deep-link-iframe");
    expect(html).toContain("Open the editor");
    expect(html.indexOf(PROFESSOR_JOURNEY_INTRO)).toBeLessThan(html.indexOf("Open the editor"));
    for (const step of PROFESSOR_JOURNEY_STEPS) {
      expect(html).toContain(`data-lti-professor-journey-step="${step.id}"`);
      expect(html).toContain(step.title);
    }
    expect(html).not.toContain("/regions/");
    expect(html).not.toContain("knowledge region");
    expect(html).not.toContain("data-org-branding-settings");
  });

  it("isolates leftover knowledge-region screens so old links never open them", () => {
    expect(read("app/lti/regions/[id]/page.tsx")).toContain('redirect("/lti/deep-link")');
    expect(read("app/lti/regions/new/page.tsx")).toContain('redirect("/lti/deep-link")');
    expect(read("app/regions/[id]/page.tsx")).toContain('redirect("/")');
    expect(read("app/regions/new/page.tsx")).toContain('redirect("/")');
    expect(read("app/demo/region/[slug]/page.tsx")).toContain('redirect("/demo/canvas")');
    expect(read("app/demo/region/[slug]/page.tsx")).not.toContain("KnowledgeRegionPage");
    expect(read("next.config.ts")).toContain('source: "/regions/:path*"');
    expect(read("next.config.ts")).toContain('source: "/demo/region/:path*"');
    expect(read("next.config.ts")).toContain('destination: "/demo/canvas"');
    const knip = read("knip.json");
    expect(knip).toContain("components/product-flow/knowledge-region-page.tsx");
    expect(knip).toContain("components/product-flow/region-simulation-setup.tsx");
    expect(knip).toContain("components/product-flow/knowledge-region-class-drift.tsx");
  });
});
