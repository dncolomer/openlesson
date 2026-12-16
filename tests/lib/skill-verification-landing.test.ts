/**
 * Leftover /skill-verification marketing page is isolated.
 * Old links never open the Skill product landing.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(__dirname, "../..");

function read(rel: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
}

function exists(rel: string): boolean {
  return fs.existsSync(path.join(REPO_ROOT, rel));
}

/** Paths that must not introduce inbound discovery of /skill-verification */
const DISCOVERY_SURFACES = [
  "app/page.tsx",
  "components/LandingNav.tsx",
  "components/Footer.tsx",
  "app/sitemap.ts",
  "app/robots.ts",
  "app/sales/page.tsx",
  "app/pricing/page.tsx",
  "components/ProductLandingPage.tsx",
  "components/UseCaseLandingPage.tsx",
  "components/SolutionsBand.tsx",
  "lib/seo/use-case-page.ts",
  "lib/seo/product-page.ts",
] as const;

describe("skill-verification leftover isolation", () => {
  it("isolates leftover skill-verification so old links never open it", () => {
    expect(read("app/skill-verification/page.tsx")).toContain('redirect("/")');
    expect(read("app/skill-verification/page.tsx")).not.toContain("SkillVerificationLanding");
    expect(read("next.config.ts")).toContain(
      '{ source: "/skill-verification", destination: "/", permanent: false }',
    );
    expect(read("knip.json")).toContain("app/skill-verification/SkillVerificationLanding.tsx");
    expect(read("knip.json")).toContain("lib/seo/product-page.ts");
  });

  it("keeps leftover landing chrome unmounted", () => {
    expect(exists("app/skill-verification/SkillVerificationLanding.tsx")).toBe(true);
    const src = read("app/skill-verification/SkillVerificationLanding.tsx");
    expect(src).toContain('data-page="skill-verification"');
    expect(src).toContain("LandingNav");
    expect(src).toContain("Footer");
  });

  it("does not add inbound marketing links from discovery surfaces", () => {
    const offenders: string[] = [];
    for (const rel of DISCOVERY_SURFACES) {
      if (!exists(rel)) continue;
      const text = read(rel);
      if (
        text.includes("/skill-verification") ||
        text.includes("skill-verification")
      ) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("homepage page.tsx remains free of skill-verification coupling", () => {
    const homepage = read("app/page.tsx");
    expect(homepage).not.toContain("skill-verification");
    expect(homepage).not.toContain("SkillVerification");
  });

  it("sitemap does not list /skill-verification", () => {
    const sitemap = read("app/sitemap.ts");
    expect(sitemap).not.toContain("skill-verification");
  });
});
