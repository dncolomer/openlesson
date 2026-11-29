/**
 * Public /embed integration page: LP Embed us CTA, MCP, REST, LMS LTI.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_APP_ORIGIN } from "@/lib/app-url";
import { ltiToolUrls } from "@/lib/lti/tool-urls";
import {
  EMBED_COPY,
  EMBED_DIRECTORY,
  EMBED_US_PATH,
  embedPageCopyText,
  embedPublicUrls,
} from "@/lib/marketing/embed";
import { EMBED_US_NAV_LABEL } from "@/lib/marketing/nav";
import { buildMcpClientConfig } from "@/lib/pow-api/mcp-proof-of-work-catalog";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("embed us public page", () => {
  it("replaces LP Contact with an Embed us button to /embed", () => {
    expect(EMBED_US_PATH).toBe("/embed");
    expect(EMBED_US_NAV_LABEL).toBe("Embed us");
    const nav = read("components/LandingNav.tsx");
    expect(nav).toContain("EMBED_US_PATH");
    expect(nav).toContain("EMBED_US_NAV_LABEL");
    expect(nav).toContain("PROTOCOL_NAV_BUTTON_CLASS");
    expect(nav).toContain("data-nav-embed");
    expect(nav).not.toContain("ENTERPRISE_SETUP_MAILTO");
    expect(nav).not.toContain("Contact");
    expect(nav).not.toContain("/login");
    expect(nav).not.toContain("/dashboard");
  });

  it("ships a magazine integration page covering MCP, REST, skill, and LTI", () => {
    const page = read("app/embed/page.tsx");
    expect(page).toContain("MarketingPageShell");
    expect(page).toContain("MarketingDirectoryHero");
    expect(page).toContain("data-embed-page");
    expect(page).toContain("data-embed-mcp");
    expect(page).toContain("data-embed-lms");
    expect(page).toContain("EMBED_COPY");
    expect(page).toContain("embedPublicUrls");
    expect(EMBED_DIRECTORY.map((link) => link.href)).toEqual([
      "#agent",
      "#mcp",
      "#rest",
      "#lms",
      "#need",
    ]);
    expect(EMBED_COPY.skillHref).toBe("/skill.md");
    expect(EMBED_COPY.docsHref).toBe("/docs/proof-of-work-api");
    const text = embedPageCopyText();
    expect(text).toContain("MCP");
    expect(text).toContain("LTI 1.3");
    expect(text).toContain("/skill.md");
    expect(text).toContain("organization_id");
    expect(text).toContain("Bearer");
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/\bTAP\b/);
  });

  it("exposes MCP client config and LMS tool URLs for this origin", () => {
    const urls = embedPublicUrls(DEFAULT_APP_ORIGIN);
    const lti = ltiToolUrls(DEFAULT_APP_ORIGIN);
    expect(urls.mcpUrl).toBe(`${DEFAULT_APP_ORIGIN}/api/mcp`);
    expect(urls.mcpConfig).toBe(buildMcpClientConfig(DEFAULT_APP_ORIGIN));
    expect(urls.skillUrl).toBe(`${DEFAULT_APP_ORIGIN}/skill.md`);
    expect(urls.ltiRows.map((row) => row.value)).toEqual([
      lti.loginUrl,
      lti.launchUrl,
      lti.jwksUrl,
      lti.deepLinkUrl,
      lti.launchUrl,
      lti.deepLinkUrl,
    ]);
  });

  it("lists /embed in the sitemap and footer", () => {
    expect(read("app/sitemap.ts")).toContain("/embed");
    expect(read("components/Footer.tsx")).toContain("EMBED_US_PATH");
    expect(read("components/Footer.tsx")).toContain("footer.embedUs");
  });
});
