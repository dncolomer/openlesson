import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SessionTopicCard } from "@/components/session-view/work-canvas-dock-bar";
import {
  ROOKMERE_CANVAS_BACKGROUND,
  ROOKMERE_CANVAS_STROKE,
  ROOKMERE_COURSE_CARD,
  ROOKMERE_CREST_PATH,
  ROOKMERE_ORGANIZATION_ID,
  ROOKMERE_PI201_DEMO_TOKEN,
  ROOKMERE_PI201_FLOW_NAME,
  ROOKMERE_PI201_PROBLEM,
  ROOKMERE_PUBLIC_FLOW_DEMOS,
  ROOKMERE_SESSION_SIDEBAR_STYLE,
  ROOKMERE_SETUP_STILL_PATH,
  ROOKMERE_STYLE_PROMPT,
  adaptRookmereLightBoardElement,
  adaptRookmereLightBoardScene,
  applyRookmereDemoProblem,
  applyRookmereLearnerChrome,
  isRookmereOrganizationId,
  isRookmereSessionSidebarStyle,
  rookmereLightBoardSceneNeedsAdapt,
} from "@/lib/demo/rookmere-brand";
import { invertSessionCanvasColor } from "@/lib/session-sidebar-style";
import {
  BOARD_INSTRUCTION_NOTE_KEY,
  boardInstructionNoteElements,
  ILE_WORK_CANVAS_STROKE_COLOR,
} from "@/lib/work-canvas/work-canvas-scene";

type RookmereBoardMark = {
  type?: string;
  strokeColor?: string | null;
  backgroundColor?: string | null;
  text?: string;
  originalText?: string;
  customData?: Record<string, unknown> | null;
};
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
    expect(rookmere.style.canvas.background).toBe(ROOKMERE_CANVAS_BACKGROUND);
    expect(ROOKMERE_CANVAS_BACKGROUND.toLowerCase()).toBe("#e4e1db");
    expect(ROOKMERE_CANVAS_BACKGROUND.toLowerCase()).not.toBe("#fbfaf7");
    expect(ROOKMERE_CANVAS_BACKGROUND.toLowerCase()).not.toBe("#ffffff");
    expect(rookmere.style.canvas.stroke).toBe(ROOKMERE_CANVAS_STROKE);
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
    expect(read("app/rookmere-session.css")).toContain("--rookmere-board: #e4e1db");
    expect(read("app/rookmere-session.css")).not.toContain("#fbfaf7");
    expect(read("app/rookmere-session.css")).toContain("background-image: none");
    expect(read("app/rookmere-session.css")).toContain("[data-unsys-canvas-command]:disabled");
    expect(read("app/rookmere-session.css")).toContain("[data-rookmere-loading]");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "--session-sidebar-text",
    );
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "adaptRookmereLightBoardScene",
    );
    expect(read("components/session-view/session-start-shell.tsx")).toContain('rookmere ? "pt-0"');
    expect(read("components/session-view/session-page-loading.tsx")).toContain(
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
        id: "q-birthday",
        title: "Birthday coincidences",
        openingQuestion: "How surprising is a shared birthday in a room of 23?",
      },
      topics: [
        {
          id: "q-birthday",
          title: "Birthday coincidences",
          subtitle: "Starting prompt",
          openingQuestion: "How surprising is a shared birthday in a room of 23?",
        },
      ],
    });
    expect(birthday.name).toBe(ROOKMERE_PI201_FLOW_NAME);
    expect(birthday.topic).toBe(ROOKMERE_PI201_PROBLEM);
    expect(birthday.topic).toContain("P(sick | +)");
    expect(birthday.question?.title).toBe("P(sick | +)");
    expect(birthday.question?.openingQuestion).toBe(ROOKMERE_PI201_PROBLEM);
    expect(birthday.topics).toHaveLength(1);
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

  it("stores inverted navy strokes so generated notes stay readable on the cream board", () => {
    const adapted = adaptRookmereLightBoardElement({
      strokeColor: "#1e1e1e",
      backgroundColor: "#f4f4f5",
    });
    expect(adapted.strokeColor).toBe(invertSessionCanvasColor(ROOKMERE_CANVAS_STROKE));
    expect(adapted.backgroundColor).toBe(invertSessionCanvasColor("#f3efe6"));
  });

  it("restyles MAGI Concepts cards, labels, and connectors for the cream board", () => {
    const prior = boardInstructionNoteElements({
      text: "Prior probability",
      x: 40,
      y: 40,
      textWidth: 220,
      label: "Concepts",
    });
    const sensitivity = boardInstructionNoteElements({
      text: "Sensitivity",
      x: 40,
      y: 200,
      textWidth: 220,
      label: "Concepts",
    });
    const connectors: RookmereBoardMark[] = [
      {
        type: "arrow",
        strokeColor: ILE_WORK_CANVAS_STROKE_COLOR,
        backgroundColor: "transparent",
      },
      {
        type: "line",
        strokeColor: "#1e1e1e",
        backgroundColor: "transparent",
      },
    ];
    const elements: RookmereBoardMark[] = [...prior.elements, ...sensitivity.elements, ...connectors];
    const scene = {
      elements,
      appState: {
        viewBackgroundColor: invertSessionCanvasColor("#0a0c10"),
        currentItemStrokeColor: "#1e1e1e",
        gridSize: 20,
      },
    };
    expect(rookmereLightBoardSceneNeedsAdapt(scene)).toBe(true);
    const adapted = adaptRookmereLightBoardScene(scene);
    expect(rookmereLightBoardSceneNeedsAdapt(adapted)).toBe(false);
    expect(adaptRookmereLightBoardScene(adapted)).toEqual(adapted);

    const storedStroke = invertSessionCanvasColor(ROOKMERE_CANVAS_STROKE);
    const storedNote = invertSessionCanvasColor("#f3efe6");
    const storedFill = invertSessionCanvasColor("#ffffff");
    const bodies = adapted.elements.filter(
      (el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "body",
    );
    const headers = adapted.elements.filter(
      (el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "header",
    );
    const labels = adapted.elements.filter(
      (el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "label",
    );
    const texts = adapted.elements.filter(
      (el) => el.customData?.[BOARD_INSTRUCTION_NOTE_KEY] === "text",
    );
    expect(bodies).toHaveLength(2);
    expect(headers).toHaveLength(2);
    expect(labels.every((el) => el.strokeColor === storedStroke)).toBe(true);
    expect(texts.every((el) => el.strokeColor === storedStroke)).toBe(true);
    const copy = texts.map((el) => String(el.originalText || el.text || "")).join("\n");
    expect(copy).toContain("Prior probability");
    expect(copy).toContain("Sensitivity");
    for (const body of bodies) {
      expect(body.backgroundColor).toBe(storedNote);
      expect(body.strokeColor).toBe(storedStroke);
    }
    for (const header of headers) {
      expect(header.backgroundColor).toBe(storedFill);
      expect(header.strokeColor).toBe(storedStroke);
    }
    expect(adapted.elements.at(-1)?.strokeColor).toBe(storedStroke);
    expect(adapted.elements.at(-2)?.strokeColor).toBe(storedStroke);
    expect(adapted.elements.at(-1)?.backgroundColor).toBe("transparent");
    expect(adapted.appState.currentItemStrokeColor).toBe(storedStroke);
    expect(adapted.appState.viewBackgroundColor).toBe(
      invertSessionCanvasColor(ROOKMERE_CANVAS_BACKGROUND),
    );
    expect(adapted.appState.gridSize).toBe(20);
    expect(adaptRookmereLightBoardScene(scene, { gridSize: 40 }).appState.gridSize).toBe(40);
  });

  it("keeps the prompt dock overlay transparent so the board grid shows around the bar", () => {
    const css = read("app/rookmere-session.css");
    const overlayAt = css.indexOf(
      "[data-rookmere-canvas] [data-unsys-canvas-prompt],\n[data-rookmere-canvas] [data-unsys-canvas-prompt-frame]",
    );
    expect(overlayAt).toBeGreaterThan(-1);
    const overlayBlock = css.slice(overlayAt, overlayAt + 420);
    expect(overlayBlock).toContain("background-color: transparent !important");
    const formAt = css.indexOf("[data-rookmere-canvas] [data-unsys-canvas-prompt-frame] form");
    expect(formAt).toBeGreaterThan(overlayAt);
    const formBlock = css.slice(formAt, formAt + 420);
    expect(formBlock).toContain("background-color: #ffffff !important");
    expect(css).toContain("[data-rookmere-canvas]");
  });
});
