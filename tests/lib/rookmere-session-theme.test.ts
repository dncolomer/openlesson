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
  ROOKMERE_PUBLIC_FLOW_DEMOS,
  ROOKMERE_SESSION_SIDEBAR_STYLE,
  ROOKMERE_SETUP_STILL_PATH,
  ROOKMERE_STYLE_PROMPT,
  applyRookmereLearnerChrome,
  isRookmereOrganizationId,
  isRookmereSessionSidebarStyle,
} from "@/lib/demo/rookmere-brand";
import {
  DEFAULT_SESSION_SIDEBAR_STYLE_TOKENS,
  EMPTY_SESSION_SIDEBAR_STYLE,
  parseSessionSidebarStyle,
} from "@/lib/session-sidebar-style";

const ROOT = join(__dirname, "../..");

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("Rookmere learner chrome is code-scoped to that org", () => {
  it("themes University of Rookmere flows and leaves every other org on the factory look", () => {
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
    expect(isRookmereSessionSidebarStyle(other.style)).toBe(false);

    const rookmere = applyRookmereLearnerChrome(ROOKMERE_ORGANIZATION_ID, {
      style: EMPTY_SESSION_SIDEBAR_STYLE,
      urls: [],
    });
    expect(rookmere.style).toEqual(ROOKMERE_SESSION_SIDEBAR_STYLE);
    expect(rookmere.style.prompt).toBe(ROOKMERE_STYLE_PROMPT);
    expect(rookmere.style.tokens.background).toBe("#f6f7f9");
    expect(rookmere.style.tokens.accent).toBe("#0f766e");
    expect(rookmere.style.tokens.text).toBe("#1a2433");
    expect(rookmere.style.canvas.background).toBe("#0a0c10");
    expect(rookmere.style.backgroundImage).toBe(ROOKMERE_SETUP_STILL_PATH);
    expect(rookmere.urls[0]).toBe(ROOKMERE_SETUP_STILL_PATH);
    expect(isRookmereSessionSidebarStyle(rookmere.style)).toBe(true);
    expect(isRookmereSessionSidebarStyle(parseSessionSidebarStyle(rookmere.style))).toBe(true);
  });

  it("keeps Universidade Aberta stills off the Rookmere overlay", () => {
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
    expect(ROOKMERE_PUBLIC_FLOW_DEMOS[0]?.token).toBe("1f1a15693ad41005bf5bb2b2b3d640e6");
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

  it("draws the Rookmere crest and course card on the session topic rail", () => {
    const html = renderToStaticMarkup(
      createElement(SessionTopicCard, {
        id: "pi-201",
        title: "Birthday coincidences",
        sidebarStyle: ROOKMERE_SESSION_SIDEBAR_STYLE,
      }),
    );
    expect(html).toContain("data-rookmere-topic-card");
    expect(html).toContain(ROOKMERE_CREST_PATH);
    expect(html).toContain(ROOKMERE_COURSE_CARD);
    expect(html).toContain("ROOKMERE");
    expect(html).not.toContain("data-session-topic-card-image");

    const defaultCard = renderToStaticMarkup(
      createElement(SessionTopicCard, {
        id: "other",
        title: "Other org",
        sidebarStyle: EMPTY_SESSION_SIDEBAR_STYLE,
        systemImages: ["/aesthetics/lunar/HE2xzURWUAAd6N2.jpeg"],
      }),
    );
    expect(defaultCard).not.toContain("data-rookmere-topic-card");
    expect(defaultCard).not.toContain(ROOKMERE_COURSE_CARD);
    expect(defaultCard).toContain("data-session-topic-card-image");
  });

  it("applies the overlay on public flow and aesthetics loaders, not via a database write", () => {
    const publicRoute = read("app/api/verification-flow/public/[token]/route.ts");
    expect(publicRoute).toContain("applyRookmereLearnerChrome");
    expect(publicRoute).not.toContain("saveOrgAesthetics");
    expect(read("app/api/aesthetics/route.ts")).toContain("applyRookmereLearnerChrome");
    expect(read("lib/organization/protocol-settings-store.ts")).toContain(
      "applyRookmereLearnerChrome",
    );
    expect(read("lib/organization/aesthetics-store.ts")).not.toContain("applyRookmereLearnerChrome");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain("data-rookmere-canvas");
    expect(read("components/session-view/session-start-shell.tsx")).toContain("data-rookmere-setup");
    expect(read("app/globals.css")).toContain("./rookmere-session.css");
    expect(read("app/rookmere-session.css")).toContain("#1a2433");
    expect(read("app/rookmere-session.css")).toContain("#0f766e");
    expect(read("app/rookmere-session.css")).toContain("background-image: none");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "--session-sidebar-text",
    );
  });
});
