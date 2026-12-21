import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { jwtVerify } from "jose";
import {
  LTI_ROLE_ADMINISTRATOR,
  LTI_ROLE_INSTRUCTOR,
  LTI_ROLE_LEARNER,
  ltiRolesCanAuthor,
  ltiRolesIncludeInstructor,
} from "@/lib/lti/claims";
import {
  createLtiAuthoredProtocol,
  learnerProblemText,
} from "@/lib/lti/deep-link-author";
import {
  deepLinkActivityText,
  deepLinkContentItem,
  deepLinkReturnForm,
  protocolDeepLinkLineItem,
  signDeepLinkingResponse,
} from "@/lib/lti/deep-link";
import { LTI_ACTIVITY_SCORE_MAXIMUM, LTI_AGS_TAG_PATH } from "@/lib/lti/unsys-score";
import { generateLtiToolKey, importLtiPrivateKey } from "@/lib/lti/keys";
import {
  parseNrpsMembers,
  nrpsDisplayName,
  nrpsNamesForIdentities,
  seedLtiRosterNames,
  parseLtiRosterNames,
} from "@/lib/lti/nrps";
import { LtiDeepLinkDone, LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { LtiDeepLinkIntro } from "@/components/lti/lti-deep-link-intro";
import { OPTIONAL_FLOW_ENFORCED_CHANNELS } from "@/lib/flow-channels";
import { resetVerificationFlowRepository } from "@/lib/protocols/verification-flow-repository";
import { convertToExcalidrawElements } from "@/lib/work-canvas/work-canvas";

describe("lti deep linking", () => {
  it("uses the activity title or problem statement as the LMS description", () => {
    expect(deepLinkActivityText({ name: "Ohm" })).toBe("Ohm");
    expect(
      deepLinkActivityText({
        name: "Demo · P(sick | +)",
        text: "A test is 99% accurate. What is P(sick | +)?",
      }),
    ).toBe("A test is 99% accurate. What is P(sick | +)?");
    expect(
      JSON.stringify(
        deepLinkContentItem("https://uncertain.systems", {
          type: "protocol",
          id: "f1",
          name: "Demo · P(sick | +)",
          publicToken: "tok",
          text: "A test is 99% accurate. What is P(sick | +)?",
        }),
      ),
    ).not.toMatch(/Verify your learning/i);
  });

  it("returns only catalog-problem content items", () => {
    expect(
      deepLinkContentItem("https://uncertain.systems", {
        type: "protocol",
        id: "f1",
        name: "Ohm",
        publicToken: "tok",
      }),
    ).toMatchObject({
      type: "ltiResourceLink",
      title: "Ohm",
      text: "Ohm",
      custom: { flow_token: "tok" },
      lineItem: protocolDeepLinkLineItem("Ohm", "tok"),
    });
    expect(protocolDeepLinkLineItem("Ohm", "tok")).toEqual({
      scoreMaximum: LTI_ACTIVITY_SCORE_MAXIMUM,
      label: "Ohm",
      resourceId: "tok",
      tag: LTI_AGS_TAG_PATH,
      submissionReview: { label: "Class view" },
    });
    const item = deepLinkContentItem("https://uncertain.systems", {
      type: "protocol",
      id: "f1",
      name: "Ohm",
      publicToken: "tok",
    });
    expect(item.custom).toEqual({ flow_token: "tok" });
    expect(item.custom).not.toHaveProperty("region_id");
    expect(item.custom).not.toHaveProperty("action");
  });

  it("signs a Deep Linking response JWT", async () => {
    const key = await generateLtiToolKey("tool-1");
    const jwt = await signDeepLinkingResponse({
      clientId: "cid",
      platformIssuer: "https://school.brightspace.com",
      deploymentId: "dep-1",
      settings: { deep_link_return_url: "https://school.brightspace.com/d2l/lti/dl" },
      contentItems: [
        deepLinkContentItem("https://uncertain.systems", {
          type: "protocol",
          id: "f1",
          name: "Ohm",
          publicToken: "tok",
        }),
      ],
      privateKey: await importLtiPrivateKey(key.privateJwk),
      kid: key.kid,
    });
    const verified = await jwtVerify(jwt, await importLtiPrivateKey(key.publicJwk), {
      issuer: "cid",
      audience: "https://school.brightspace.com",
    });
    expect(verified.payload["https://purl.imsglobal.org/spec/lti/claim/message_type"]).toBe(
      "LtiDeepLinkingResponse",
    );
    expect(deepLinkReturnForm("https://school.brightspace.com/d2l/lti/dl", jwt)).toContain(
      "name=\"JWT\"",
    );
  });

  it("signs a protocol content item with a line item and activity description", async () => {
    const key = await generateLtiToolKey("tool-2");
    const item = deepLinkContentItem("https://uncertain.systems", {
      type: "protocol",
      id: "f1",
      name: "Medical test Bayes",
      publicToken: "bayes-tok",
    });
    const jwt = await signDeepLinkingResponse({
      clientId: "cid",
      platformIssuer: "https://school.brightspace.com",
      deploymentId: "dep-1",
      settings: { deep_link_return_url: "https://moodle.example/mod/lti/contentitem_return.php" },
      contentItems: [item],
      privateKey: await importLtiPrivateKey(key.privateJwk),
      kid: key.kid,
    });
    const verified = await jwtVerify(jwt, await importLtiPrivateKey(key.publicJwk), {
      issuer: "cid",
      audience: "https://school.brightspace.com",
    });
    const items = verified.payload[
      "https://purl.imsglobal.org/spec/lti-dl/claim/content_items"
    ] as Array<Record<string, unknown>>;
    expect(items[0]).toMatchObject({
      type: "ltiResourceLink",
      title: "Medical test Bayes",
      text: "Medical test Bayes",
      custom: { flow_token: "bayes-tok" },
      lineItem: {
        scoreMaximum: LTI_ACTIVITY_SCORE_MAXIMUM,
        tag: LTI_AGS_TAG_PATH,
      },
    });
  });
});

describe("lti author roles", () => {
  it("allows instructor and administrator roles, not learners", () => {
    expect(ltiRolesCanAuthor([LTI_ROLE_INSTRUCTOR])).toBe(true);
    expect(ltiRolesCanAuthor([LTI_ROLE_ADMINISTRATOR])).toBe(true);
    expect(
      ltiRolesCanAuthor([
        "http://purl.imsglobal.org/vocab/lis/v2/institution/person#Administrator",
      ]),
    ).toBe(true);
    expect(ltiRolesCanAuthor([LTI_ROLE_LEARNER])).toBe(false);
    expect(ltiRolesCanAuthor([])).toBe(false);
    expect(ltiRolesIncludeInstructor([LTI_ROLE_INSTRUCTOR])).toBe(true);
    expect(ltiRolesIncludeInstructor([LTI_ROLE_LEARNER])).toBe(false);
  });
});

describe("lti authored protocol", () => {
  it("joins the optional learner note onto the problem text", () => {
    expect(learnerProblemText(" Compute PPV. ", " Show your steps. ")).toBe(
      "Compute PPV.\n\nShow your steps.",
    );
    expect(learnerProblemText("Compute PPV.", "")).toBe("Compute PPV.");
  });

  it("creates a text-only protocol owned by the launching organization", async () => {
    resetVerificationFlowRepository();
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Medical test Bayes",
      problem: "A test is 99% accurate. Prevalence is 0.5%. What is P(disease | positive)?",
      note: "Write the steps you take.",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow.name).toBe("Medical test Bayes");
    expect(created.flow.organizationId).toBe("org-1");
    expect(created.flow.ownerUserId).toBe("org-admin");
    expect(created.flow.topic).toContain("P(disease | positive)");
    expect(created.flow.topic).toContain("Write the steps you take.");
    expect(created.flow.publicToken).toBeTruthy();
    expect(created.flow.enforcedChannels).toEqual(OPTIONAL_FLOW_ENFORCED_CHANNELS);
    expect(created.flow.artifacts).toEqual([]);
    expect(created.flow.unsysModelSeed).toBeNull();
  });

  it("applies an optional time limit from the editor", async () => {
    resetVerificationFlowRepository();
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Timed Bayes",
      problem: "Compute PPV.",
      durationMinutes: 20,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow.durationMinutes).toBe(20);
  });

  it("stores a prepared starting board on the protocol", async () => {
    resetVerificationFlowRepository();
    const [element] = convertToExcalidrawElements(
      [
        {
          type: "text",
          id: "open-1",
          x: 12,
          y: 24,
          width: 240,
          height: 48,
          text: "Start from this note",
        },
      ],
      { regenerateIds: false },
    );
    const created = await createLtiAuthoredProtocol({
      ownerUserId: "org-admin",
      organizationId: "org-1",
      title: "Board first",
      problem: "",
      openingCanvasScene: { elements: [element], appState: {}, files: {} },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.flow.openingCanvasScene?.elements.some((item) => item.id === "open-1")).toBe(
      true,
    );
  });
});

describe("lti deep link picker", () => {
  it("renders a create-activity form and reuse list", () => {
    const html = renderToStaticMarkup(createElement(LtiDeepLinkPicker));
    expect(html).toContain("Uncertain Systems");
    expect(html).toContain("Pick or create a catalog problem");
    expect(html).toContain("Create a new activity");
    expect(html).toContain("Reuse one of your existing activities");
    expect(html).toContain("data-lti-start-options");
    expect(html).toContain("data-lti-reuse-toggle");
    expect(html).toContain("data-lti-deep-link-create-problem");
    expect(html).toContain("value=\"create_protocol\"");
    expect(html).toContain("name=\"problem\"");
    expect(html).toContain("Activity title");
    expect(html).toContain("What students solve");
    expect(html).toContain("Instructions for students");
    expect(html).toContain("Text only; voice, camera and file uploads stay off.");
    expect(html).toContain("data-lti-commands-authoring");
    expect(html).toContain("Suggest tools for this problem");
    expect(html).toContain("Student input");
    expect(html).toContain("Power tools");
    expect(html).toContain("data-lti-student-input-none");
    expect(html).toContain("data-lti-power-tool=\"simplify\"");
    expect(html).toContain("data-lti-power-tool=\"breakdown\"");
    expect(html).toContain("data-lti-power-tool=\"concepts\"");
    expect(html).toContain("data-lti-power-tool=\"suggest-insight\"");
    expect(html).toContain("Answer box");
    expect(html).toContain("Pick a ready problem from the catalog");
    expect(html).toContain("data-lti-public-catalog");
    expect(html).not.toContain("Coming soon");
    expect(html).toContain("Starting board (optional)");
    expect(html).toContain("data-activity-prepare-canvas");
    expect(html).toContain("Reference solve");
    expect(html).not.toContain("data-lti-simulate-class");
    expect(html).not.toContain("Add a simulated class");
    expect(html).not.toContain("Mix of approaches");
    expect(html).toContain("Record your reference solve");
    expect(html).not.toContain("Start on the canvas");
    expect(html).not.toContain("data-lti-reference-canvas");
    expect(html).toContain("Class view");
    expect(html).toContain("Add to course");
    expect(html).not.toContain("data-lti-deep-link-protocols");
    expect(html).not.toContain("Loading your activities…");
    expect(html).not.toContain("No activities in this organization yet.");
    expect(html).not.toMatch(/>\s*Add\s*</);
    expect(html).toContain("data-lti-class-map");
    expect(html).toContain("The class view fills in as students work");
    expect(html).toContain("three readings: Reference");
    expect(html).toContain("Solve once on the canvas if you want your own reference");
    expect(html).not.toContain("Add a simulated class first");
    expect(html).toContain("data-lti-class-map-empty");
    expect(html).not.toContain('value="region"');
    expect(html).not.toMatch(/\bon the left\b/i);
    expect(html).not.toContain("Create knowledge region");
    expect(html).not.toContain("Existing protocols");
    expect(html).not.toContain("Extended Commands JSON");
    expect(html).not.toContain("lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]");
    expect(html).toContain("max-w-3xl");
    expect(html).toContain("data-activity-exercise-time");
    expect(html).not.toContain("xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)]");
    expect(html).not.toContain("Live preview");
    expect(html).not.toContain("data-lti-commands-preview");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
  });
});

describe("lti deep link intro", () => {
  it("explains the editor and opens a new page, without the cramped form", () => {
    const html = renderToStaticMarkup(createElement(LtiDeepLinkIntro));
    expect(html).toContain("Uncertain Systems");
    expect(html).toContain("Add activity");
    expect(html).toContain("Pick or create a catalog problem");
    expect(html).toContain("Open the editor");
    expect(html).not.toContain("Open the editor in a new page");
    expect(html).toContain("data-lti-deep-link-intro");
    expect(html).toContain("data-lti-deep-link-iframe");
    expect(html).toContain("data-lti-deep-link-about");
    expect(html).toContain("data-lti-professor-journey");
    expect(html).toContain("How this activity works");
    expect(html).not.toContain("data-org-branding-settings");
    expect(html).toContain("Uncertain Systems is for group activities on a canvas");
    expect(html).toContain("Moodle and Canvas LMS use the same steps");
    expect(html).toContain("Get the problem ready");
    expect(html).toContain("Read-only uncertainty tree");
    expect(html).toContain("Students work on the canvas");
    expect(html).toContain("Group view");
    expect(html).toContain("distance to the reference embeddings");
    expect(html).toContain("Uncertainty reduction");
    expect(html).toContain("Skills");
    expect(html).toContain("AI use");
    expect(html).toContain('href="https://www.uncertain.systems"');
    expect(html).toContain('href="https://www.uncertain.systems/demo/canvas"');
    expect(html).toContain('href="https://www.uncertain.systems/demo/moodle"');
    expect(html).toContain("data-lti-canvas-demo");
    expect(html).toContain("data-lti-moodle-demo");
    expect(html).toContain("three readings");
    expect(html).toContain('target="_blank"');
    expect(html).toContain("data-lti-uncertain-systems-site");
    expect(html.indexOf("Uncertain Systems is for group activities on a canvas")).toBeLessThan(
      html.indexOf("Open the editor"),
    );
    expect(html.indexOf("Open the editor")).toBeLessThan(html.indexOf("How this activity works"));
    expect(html).not.toContain("verification flow");
    expect(html).not.toContain("knowledge region");
    expect(html).toContain("max-w-full");
    expect(html).not.toContain("max-w-lg");
    expect(html).not.toContain("data-lti-deep-link-create-problem");
    expect(html).not.toContain("Extended Commands JSON");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
  });

  it("shows a close-tab message after the editor finishes", () => {
    const html = renderToStaticMarkup(createElement(LtiDeepLinkDone));
    expect(html).toContain("Done, you can close this tab");
    expect(html).not.toMatch(/openlesson/i);
  });
});

describe("nrps members", () => {
  it("maps membership names onto LTI user ids", () => {
    const members = parseNrpsMembers({
      members: [{ user_id: "user-9", name: "Ada", email: "ada@school.edu", roles: [] }],
    });
    expect(nrpsDisplayName(members, "user-9")).toBe("Ada");
    const identity = "lti:https://school.brightspace.com:user-9";
    expect(
      nrpsNamesForIdentities({
        members,
        identities: [identity, "guest-1"],
        issuer: "https://school.brightspace.com",
      }),
    ).toEqual({ [identity]: "Ada" });
    expect(seedLtiRosterNames({ identity, displayName: "Ada Lovelace" })).toEqual({
      [identity]: "Ada Lovelace",
    });
    expect(parseLtiRosterNames({ [identity]: "Ada", "": "skip" })).toEqual({
      [identity]: "Ada",
    });
  });
});
