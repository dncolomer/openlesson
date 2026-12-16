import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SessionTopicCard } from "@/components/session-view/work-canvas-dock-bar";
import {
  ROOKMERE_COURSE_CARD,
  ROOKMERE_CREST_PATH,
  ROOKMERE_ORGANIZATION_ID,
  ROOKMERE_PI201_DEMO_TOKEN,
  ROOKMERE_PI201_FLOW_NAME,
  ROOKMERE_PI201_PROBLEM,
  ROOKMERE_PUBLIC_FLOW_DEMOS,
  applyRookmereDemoProblem,
  applyRookmereLearnerChrome,
  isRookmereOrganizationId,
} from "@/lib/demo/rookmere-brand";
import {
  DEFAULT_SESSION_SIDEBAR_STYLE_TOKENS,
  EMPTY_SESSION_SIDEBAR_STYLE,
} from "@/lib/session-sidebar-style";

const ROOT = join(__dirname, "../..");

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("Rookmere learner chrome is code-scoped to that org", () => {
  it("keeps applyRookmereLearnerChrome as a no-op so hosted screens stay light or dark", () => {
    expect(isRookmereOrganizationId(ROOKMERE_ORGANIZATION_ID)).toBe(true);
    expect(isRookmereOrganizationId("4fc8d067-811a-40f5-a716-5fe06cd7bb9e")).toBe(true);
    expect(isRookmereOrganizationId("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")).toBe(false);
    expect(isRookmereOrganizationId("")).toBe(false);

    const other = applyRookmereLearnerChrome("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", {
      style: EMPTY_SESSION_SIDEBAR_STYLE,
      urls: ["https://portal.uab.pt/wp-content/uploads/2017/10/IG_PalacioCeia.jpg"],
    });
    expect(other.style.tokens).toEqual(DEFAULT_SESSION_SIDEBAR_STYLE_TOKENS);
    expect(other.style.prompt).toBe("");
    expect(other.urls).toEqual([
      "https://portal.uab.pt/wp-content/uploads/2017/10/IG_PalacioCeia.jpg",
    ]);

    const rookmere = applyRookmereLearnerChrome(ROOKMERE_ORGANIZATION_ID, {
      style: EMPTY_SESSION_SIDEBAR_STYLE,
      urls: [],
    });
    expect(rookmere.style).toEqual(EMPTY_SESSION_SIDEBAR_STYLE);
    expect(rookmere.urls).toEqual([]);
  });

  it("does not overlay Rookmere chrome onto another org's stored stills", () => {
    const uabStill = "https://portal.uab.pt/wp-content/uploads/2017/10/IG_PalacioCeia.jpg";
    const uab = applyRookmereLearnerChrome("not-rookmere", {
      style: {
        ...EMPTY_SESSION_SIDEBAR_STYLE,
        backgroundImage: uabStill,
      },
      urls: [uabStill],
    });
    expect(uab.style.backgroundImage).toBe(uabStill);
    expect(uab.style.tokens.background).toBe(DEFAULT_SESSION_SIDEBAR_STYLE_TOKENS.background);
    expect(uab.urls).toEqual([uabStill]);
  });

  it("lists the known public Rookmere /v/ demos and ships crest assets", () => {
    expect(ROOKMERE_PUBLIC_FLOW_DEMOS.length).toBeGreaterThan(0);
    expect(ROOKMERE_PUBLIC_FLOW_DEMOS[0]?.token).toBe(ROOKMERE_PI201_DEMO_TOKEN);
    expect(ROOKMERE_PUBLIC_FLOW_DEMOS[0]?.path).toBe(
      "/v/1f1a15693ad41005bf5bb2b2b3d640e6",
    );
    expect(existsSync(join(ROOT, "public/branding/rookmere/rookmere-crest.svg"))).toBe(true);
    expect(existsSync(join(ROOT, "public/branding/rookmere/rookmere-logo.svg"))).toBe(true);
    expect(existsSync(join(ROOT, "public/branding/rookmere/rookmere-setup-panel.svg"))).toBe(true);
    expect(read("public/branding/rookmere/rookmere-crest.svg")).toContain("#1a2433");
    expect(read("public/branding/rookmere/rookmere-crest.svg")).toContain("#b8955f");
    expect(read("public/branding/rookmere/rookmere-logo.svg")).toContain("ROOKMERE");
  });

  it("uses the org logo bar on the session topic rail instead of the Rookmere crest card", () => {
    const html = renderToStaticMarkup(
      createElement(SessionTopicCard, {
        id: "pi-201",
        title: "Birthday coincidences",
      }),
    );
    expect(html).toContain("data-canvas-org-logo-bar");
    expect(html).toContain("data-hosted-appearance-toggle");
    expect(html).not.toContain("data-rookmere-topic-card");
    expect(html).not.toContain(ROOKMERE_CREST_PATH);
    expect(html).not.toContain(ROOKMERE_COURSE_CARD);
    expect(html).not.toContain("data-session-topic-card-image");

    const defaultCard = renderToStaticMarkup(
      createElement(SessionTopicCard, {
        id: "other",
        title: "Other org",
      }),
    );
    expect(defaultCard).not.toContain("data-rookmere-topic-card");
    expect(defaultCard).not.toContain(ROOKMERE_COURSE_CARD);
    expect(defaultCard).not.toContain("data-session-topic-card-image");
    expect(defaultCard).not.toContain("CANVAS");
  });

  it("keeps demo problem overlay without painting hosted chrome from loaders", () => {
    const publicRoute = read("app/api/verification-flow/public/[token]/route.ts");
    expect(publicRoute).not.toContain("applyRookmereLearnerChrome");
    expect(publicRoute).not.toContain("saveOrgAesthetics");
    expect(read("app/api/aesthetics/route.ts")).not.toContain("applyRookmereLearnerChrome");
    expect(read("lib/organization/protocol-settings-store.ts")).not.toContain(
      "applyRookmereLearnerChrome",
    );
    expect(read("lib/organization/aesthetics-store.ts")).not.toContain("applyRookmereLearnerChrome");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).not.toContain("data-rookmere-canvas");
    expect(read("app/globals.css")).not.toContain("./rookmere-session.css");
    expect(existsSync(join(ROOT, "app/rookmere-session.css"))).toBe(false);
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "unsysCanvasBoardExcalidrawChrome",
    );
    expect(read("components/session-view/session-page-loading.tsx")).not.toContain(
      "data-rookmere-loading",
    );
    expect(read("app/api/verification-flow/public/[token]/route.ts")).toContain(
      "applyRookmereDemoProblem",
    );
    expect(read("public/branding/rookmere/rookmere-setup-panel.svg")).toContain(
      'transform="translate(360 450)"',
    );
    expect(read("public/branding/rookmere/rookmere-setup-panel.svg")).not.toContain(
      "translate(178.6",
    );
  });

  it("overlays the Bayesian PI-201 problem on the catalog token without a database write", () => {
    const birthday = applyRookmereDemoProblem(ROOKMERE_PI201_DEMO_TOKEN, {
      name: "Demo · Birthday coincidences",
      topic: "How surprising is a shared birthday in a room of 23?",
      questionCount: 3,
      emptyPool: false,
      exactProblemOnCanvas: false,
      openingCanvasScene: { elements: [{ id: "birthday" }] },
      question: {
        id: "old",
        title: "Birthday",
        openingQuestion: "old",
      },
    });
    expect(birthday.name).toBe(ROOKMERE_PI201_FLOW_NAME);
    expect(birthday.topic).toBe(ROOKMERE_PI201_PROBLEM);
    expect(birthday.exactProblemOnCanvas).toBe(true);
    expect(birthday.openingCanvasScene).toBeNull();
    expect(birthday.questionCount).toBe(1);

    const other = applyRookmereDemoProblem("d3ce18d4da8cd36fe639710231ce3d97", {
      name: "UAB demo",
      topic: "Keep this",
    });
    expect(other.name).toBe("UAB demo");
    expect(other.topic).toBe("Keep this");
  });
});
