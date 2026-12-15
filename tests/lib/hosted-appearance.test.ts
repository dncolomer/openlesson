import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OrganizationBrandingSettings } from "@/components/organization/branding-settings";
import {
  CanvasOrgLogoBar,
  resolveCanvasOrgLogoSrc,
} from "@/components/session-view/canvas-org-logo";
import { BRAND_LOGO_PATH } from "@/lib/brand";
import { SessionPageLoading } from "@/components/session-view/session-page-loading";
import { SessionTopicCard } from "@/components/session-view/work-canvas-dock-bar";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import {
  HOSTED_APPEARANCE_BOOT_SCRIPT,
  HOSTED_APPEARANCE_DEFAULT,
  HOSTED_APPEARANCE_STORAGE_KEY,
  readHostedAppearanceCookie,
  HOSTED_DARK_CANVAS,
  HOSTED_LIGHT_CANVAS,
  adaptHostedLightBoardElement,
  adaptHostedLightBoardScene,
  hostedAppearanceSidebarStyle,
  hostedLightBoardGridStroke,
  HOSTED_LIGHT_BOARD_GRID_STROKE,
  hostedLightBoardSceneNeedsAdapt,
  parseHostedAppearance,
  resolveHostedAppearance,
} from "@/lib/hosted-appearance";
import { IGNORED_ACCOUNT_BRANDING_KEYS } from "@/lib/organization/account-branding";
import { ACCOUNT_API_BASE } from "@/lib/api/agent-api-paths";
import { invertSessionCanvasColor } from "@/lib/session-sidebar-style";
import {
  BOARD_INSTRUCTION_NOTE_KEY,
  boardInstructionNoteElements,
  ILE_WORK_CANVAS_STROKE_COLOR,
} from "@/lib/work-canvas/work-canvas-scene";

const ROOT = join(__dirname, "../..");

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("hosted appearance and org logo branding", () => {
  it("resolves light and dark, following system when nothing is stored", () => {
    expect(parseHostedAppearance("Light")).toBe("light");
    expect(parseHostedAppearance("black")).toBe("dark");
    expect(parseHostedAppearance("nope")).toBeNull();
    expect(resolveHostedAppearance({ stored: "light", prefersDark: true })).toBe("light");
    expect(resolveHostedAppearance({ stored: null, prefersDark: false })).toBe("light");
    expect(resolveHostedAppearance({ stored: null, prefersDark: true })).toBe("dark");
    expect(HOSTED_APPEARANCE_STORAGE_KEY).toBe("unsys-hosted-appearance");
    expect(HOSTED_APPEARANCE_DEFAULT).toBe("dark");
    expect(readHostedAppearanceCookie("unsys-hosted-appearance=light")).toBe("light");
    expect(readHostedAppearanceCookie("other=1; unsys-hosted-appearance=dark")).toBe("dark");
    expect(readHostedAppearanceCookie("")).toBeNull();
    const light = hostedAppearanceSidebarStyle("light");
    const dark = hostedAppearanceSidebarStyle("dark");
    expect(light.backgroundImage).toBeNull();
    expect(dark.backgroundImage).toBeNull();
    expect(light.tokens.background).toMatch(/#f7f7f8/i);
    expect(dark.tokens.background).toMatch(/#111113/i);
    expect(light.canvas.background).not.toBe(dark.canvas.background);
    expect(light.canvas.zenMode).toBe(dark.canvas.zenMode);
    expect(light.canvas.gridMode).toBe(false);
    expect(dark.canvas.gridMode).toBe(false);
    expect(HOSTED_LIGHT_CANVAS.zenMode).toBe(HOSTED_DARK_CANVAS.zenMode);
    expect(HOSTED_LIGHT_CANVAS.gridMode).toBe(false);
    expect(HOSTED_DARK_CANVAS.gridMode).toBe(false);
  });

  it("keeps account branding as a logo only and ignores old fields", () => {
    expect(ACCOUNT_API_BASE).toBe("/api/v3/account");
    expect(existsSync(join(ROOT, "app/api/v3/account/route.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "app/api/lti/account/route.ts"))).toBe(true);
    expect(IGNORED_ACCOUNT_BRANDING_KEYS).toEqual(
      expect.arrayContaining([
        "palette",
        "theme",
        "aesthetics",
        "sidebar_style",
        "background_image",
        "loading_logo",
      ]),
    );
    expect(read("lib/pow-api/agent-account.ts")).toContain("parseLogoPayload");
    expect(read("app/api/aesthetics/route.ts")).toContain("accepted");
    expect(read("app/api/aesthetics/route.ts")).toContain("ignored");
  });

  it("seeds appearance before first paint and uses generic light canvas chrome", () => {
    expect(read("components/hosted-appearance-shell.tsx")).toContain("useLayoutEffect");
    expect(read("components/hosted-appearance-shell.tsx")).toContain("suppressHydrationWarning");
    expect(read("app/layout.tsx")).toContain("HOSTED_APPEARANCE_BOOT_SCRIPT");
    expect(HOSTED_APPEARANCE_BOOT_SCRIPT).toContain(HOSTED_APPEARANCE_STORAGE_KEY);
    expect(HOSTED_APPEARANCE_BOOT_SCRIPT).toContain("data-hosted-appearance");
    expect(HOSTED_APPEARANCE_BOOT_SCRIPT).toContain("document.cookie");
    expect(HOSTED_APPEARANCE_BOOT_SCRIPT).not.toContain("localStorage");
    expect(HOSTED_APPEARANCE_BOOT_SCRIPT).not.toContain("matchMedia");
    expect(read("app/layout.tsx")).toContain("data-hosted-appearance={appearance}");
    expect(read("app/layout.tsx")).toContain("cookies()");
    expect(read("app/globals.css")).not.toContain("rookmere-session.css");
    expect(existsSync(join(ROOT, "app/rookmere-session.css"))).toBe(false);
    const css = read("app/hosted-appearance.css");
    expect(css).toContain('[data-hosted-appearance="light"]');
    expect(css).toContain("[data-unsys-canvas-command]");
    expect(css).toContain("[data-unsys-canvas-prompt]");
    expect(css).not.toContain("data-rookmere-canvas");
    expect(css).toContain("font-size: 11px");
    expect(css).toContain("min-height: 28px");
    expect(css).toContain("[data-canvas-org-logo-bar]");
    expect(css).toContain("[data-session-console-scan]");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "adaptHostedLightBoardScene",
    );
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).not.toContain(
      "isRookmereSessionSidebarStyle",
    );
  });

  it("renders a calm logo bar, loading plate, and branding settings", () => {
    const logo = renderToStaticMarkup(
      createElement(CanvasOrgLogoBar, { logoUrl: "/unsyslogo.jpeg" }),
    );
    expect(logo).toContain("data-canvas-org-logo=");
    expect(logo).toContain("/unsyslogo.jpeg");
    expect(logo).toContain("data-hosted-appearance-toggle");
    expect(logo).not.toContain("data-session-topic-card-image");
    expect(logo).not.toContain(">CANVAS<");

    const emptyCard = renderToStaticMarkup(
      createElement(SessionTopicCard, { id: "topic", title: "Topic" }),
    );
    expect(emptyCard).toContain("data-canvas-org-logo-bar");
    expect(emptyCard).toContain("data-canvas-org-logo=");
    expect(emptyCard).toContain("data-canvas-default-logo");
    expect(emptyCard).toContain("data-canvas-org-logo-counter");
    expect(emptyCard).toContain("data-hosted-appearance-toggle-compact");
    expect(emptyCard).toContain(BRAND_LOGO_PATH);
    expect(emptyCard).not.toContain("CANVAS");
    expect(emptyCard).not.toContain("data-session-topic-card-image");
    expect(emptyCard).not.toContain("data-rookmere-topic-card");
    expect(resolveCanvasOrgLogoSrc(null)).toEqual({
      src: BRAND_LOGO_PATH,
      isDefault: true,
    });
    expect(resolveCanvasOrgLogoSrc("  ")).toEqual({
      src: BRAND_LOGO_PATH,
      isDefault: true,
    });
    expect(resolveCanvasOrgLogoSrc("https://cdn.example/org.png")).toEqual({
      src: "https://cdn.example/org.png",
      isDefault: false,
    });
    const custom = renderToStaticMarkup(
      createElement(CanvasOrgLogoBar, { logoUrl: "https://cdn.example/org.png" }),
    );
    expect(custom).toContain("https://cdn.example/org.png");
    expect(custom).not.toContain("data-canvas-default-logo");
    expect(existsSync(join(ROOT, "public/unsyslogo.jpeg"))).toBe(true);
    const hostedCss = read("app/hosted-appearance.css");
    expect(hostedCss).toContain("[data-canvas-org-logo][data-canvas-default-logo]");
    expect(hostedCss).toContain("filter: invert(1)");
    const frame = read("components/verification-interface-frame.tsx");
    expect(frame).toContain("data-settings-preview-kicker");
    expect(frame).toContain("TapLiveClock");
    expect(frame).not.toContain("absolute left-3 top-3");
    expect(read("app/preview/[token]/page.tsx")).toContain("loadOrganizationBranding");
    expect(read("app/prepare/[token]/page.tsx")).toContain("loadOrganizationBranding");

    const loading = renderToStaticMarkup(createElement(SessionPageLoading, { message: "Starting" }));
    expect(loading).toContain("data-hosted-loading");
    expect(loading).toContain("data-hosted-appearance-toggle");
    expect(loading).not.toContain("data-session-page-loading-wash");
    expect(loading).not.toContain("data-rookmere-loading");

    const branding = renderToStaticMarkup(createElement(OrganizationBrandingSettings));
    expect(branding).toContain("data-org-branding-settings");
    expect(branding).toContain("Canvas logo");
    expect(branding).toContain("transparent PNG or SVG");
    expect(branding).not.toMatch(/openlesson/i);
    expect(branding).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
    expect(branding).not.toContain("—");

    const shell = renderToStaticMarkup(
      createElement(LtiThemeShell, { theme: "light" }, createElement("span", null, "body")),
    );
    expect(shell).toContain("data-lti-shell");
    expect(shell).toContain("data-hosted-appearance-toggle");
    expect(shell).toContain("body");
    expect(read("app/hosted-appearance.css")).toContain("hosted-appearance-dock");
    expect(read("components/organization/branding-settings.tsx")).toContain(
      "data-org-branding-preview-light",
    );
    expect(read("components/organization/branding-settings.tsx")).toContain(
      "data-org-branding-preview-dark",
    );
  });

  it("inverts MAGI ink for the hosted light board", () => {
    const adapted = adaptHostedLightBoardElement({
      strokeColor: "#1e1e1e",
      backgroundColor: "#f4f4f5",
    });
    expect(adapted.strokeColor).toBe(invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.stroke));
    expect(adapted.backgroundColor).toBe(invertSessionCanvasColor("#f4f4f5"));

    const prior = boardInstructionNoteElements({
      text: "Prior probability",
      x: 40,
      y: 40,
      textWidth: 220,
      label: "Concepts",
    });
    const scene = {
      elements: [
        ...prior.elements,
        {
          type: "arrow",
          strokeColor: ILE_WORK_CANVAS_STROKE_COLOR,
          backgroundColor: "transparent",
        },
      ],
      appState: {
        viewBackgroundColor: invertSessionCanvasColor("#0a0c10"),
        currentItemStrokeColor: "#1e1e1e",
        gridSize: 20,
      },
    };
    expect(hostedLightBoardSceneNeedsAdapt(scene)).toBe(true);
    const next = adaptHostedLightBoardScene(scene);
    expect(hostedLightBoardSceneNeedsAdapt(next)).toBe(false);
    expect(adaptHostedLightBoardScene(next)).toEqual(next);
    const storedStroke = invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.stroke);
    expect(next.appState.currentItemStrokeColor).toBe(storedStroke);
    expect(next.appState.viewBackgroundColor).toBe(
      invertSessionCanvasColor(HOSTED_LIGHT_CANVAS.background),
    );
    expect(
      next.elements
        .filter(
          (el) =>
            "customData" in el &&
            (el as { customData?: Record<string, unknown> }).customData?.[
              BOARD_INSTRUCTION_NOTE_KEY
            ] === "text",
        )
        .every((el) => el.strokeColor === storedStroke),
    ).toBe(true);
    expect(next.appState.gridSize).toBe(20);
    expect(hostedLightBoardGridStroke("#282828")).toBe(HOSTED_LIGHT_BOARD_GRID_STROKE);
    expect(hostedLightBoardGridStroke("rgb(47, 47, 47)")).toBe(HOSTED_LIGHT_BOARD_GRID_STROKE);
    expect(hostedLightBoardGridStroke("#333330")).toBeNull();
    expect(HOSTED_LIGHT_BOARD_GRID_STROKE).toMatch(/rgba\(24, 24, 27, 0\.0[5-9]\)/);
    const css = read("app/hosted-appearance.css");
    expect(css).toContain("[data-ile-start-hook-line]");
    expect(css).toContain("#3f3f46");
    expect(css).toContain("#d4d4d8");
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).toContain(
      "installHostedLightBoardGridPatch",
    );
    expect(read("components/unsys-canvas/unsys-canvas-host.tsx")).not.toContain("gridSize: 40");
  });
});
