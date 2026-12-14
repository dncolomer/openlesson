import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OrganizationBrandingSettings } from "@/components/organization/branding-settings";
import { CanvasOrgLogoBar } from "@/components/session-view/canvas-org-logo";
import { SessionPageLoading } from "@/components/session-view/session-page-loading";
import { SessionTopicCard } from "@/components/session-view/work-canvas-dock-bar";
import { LtiThemeShell } from "@/components/lti/lti-theme-shell";
import {
  HOSTED_APPEARANCE_STORAGE_KEY,
  hostedAppearanceSidebarStyle,
  parseHostedAppearance,
  resolveHostedAppearance,
} from "@/lib/hosted-appearance";
import { IGNORED_ACCOUNT_BRANDING_KEYS } from "@/lib/organization/account-branding";
import { ACCOUNT_API_BASE } from "@/lib/api/agent-api-paths";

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
    const light = hostedAppearanceSidebarStyle("light");
    const dark = hostedAppearanceSidebarStyle("dark");
    expect(light.backgroundImage).toBeNull();
    expect(dark.backgroundImage).toBeNull();
    expect(light.tokens.background).toMatch(/#f7f7f8/i);
    expect(dark.tokens.background).toMatch(/#111113/i);
    expect(light.canvas.background).not.toBe(dark.canvas.background);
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

  it("renders a calm logo bar, loading plate, and branding settings", () => {
    const logo = renderToStaticMarkup(
      createElement(CanvasOrgLogoBar, { logoUrl: "/unsyslogo.jpeg" }),
    );
    expect(logo).toContain("data-canvas-org-logo=");
    expect(logo).toContain("/unsyslogo.jpeg");
    expect(logo).toContain("data-hosted-appearance-toggle");
    expect(logo).not.toContain("data-session-topic-card-image");

    const emptyCard = renderToStaticMarkup(
      createElement(SessionTopicCard, { id: "topic", title: "Topic" }),
    );
    expect(emptyCard).toContain("data-canvas-org-logo-empty");
    expect(emptyCard).not.toContain("data-session-topic-card-image");
    expect(emptyCard).not.toContain("data-rookmere-topic-card");

    const loading = renderToStaticMarkup(createElement(SessionPageLoading, { message: "Starting" }));
    expect(loading).toContain("data-hosted-loading");
    expect(loading).toContain("data-hosted-appearance-toggle");
    expect(loading).not.toContain("data-session-page-loading-wash");
    expect(loading).not.toContain("data-rookmere-loading");

    const branding = renderToStaticMarkup(createElement(OrganizationBrandingSettings));
    expect(branding).toContain("data-org-branding-settings");
    expect(branding).toContain("Canvas logo");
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
  });
});
