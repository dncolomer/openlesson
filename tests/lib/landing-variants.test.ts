import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  LANDING_HERO_COPY,
  LANDING_HERO_STILL,
  LANDING_USES,
  landingHeroCopyText,
} from "@/lib/marketing/landing-variants";
import { PLATFORM_CORE, PLATFORM_HERO } from "@/lib/marketing/platform";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

describe("live landing hero", () => {
  it("does not ship the LP design-variant comparison route", () => {
    expect(existsSync(join(ROOT, "app/marketing/lp-variants/page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/marketing/lp-variants/layout.tsx"))).toBe(false);
    const home = read("app/page.tsx");
    const heroes = read("components/marketing/landing-heroes.tsx");
    const sitemap = read("app/sitemap.ts");
    const nextConfig = read("next.config.ts");
    expect(home).toContain("LandingHeroEditorial");
    expect(home).not.toContain("LandingHeroTriptych");
    expect(home).not.toContain("LandingHeroStrip");
    expect(heroes).not.toContain("LandingHeroTriptych");
    expect(heroes).not.toContain("LandingHeroStrip");
    expect(heroes).not.toContain("LandingRegionImageVariants");
    expect(heroes).toContain("ArchitecturalPlate");
    expect(heroes).toContain("LANDING_ARCHITECTURAL_PLATE");
    expect(heroes).not.toContain("AccelerandoRun");
    expect(sitemap).not.toContain("/marketing/lp-variants");
    expect(nextConfig).not.toContain('source: "/marketing/lp-variants"');
  });

  it("ships medium-length copy with a platform hero and a separate work canvas", () => {
    expect(LANDING_HERO_COPY.h1).toBe(PLATFORM_HERO.h1);
    expect(LANDING_USES.map((item) => item.name)).toEqual(["Protocols"]);
    for (const use of LANDING_USES) {
      expect(use.body).toBe("");
      expect(use.dek.split(" ").length).toBeGreaterThanOrEqual(6);
    }
    expect(LANDING_USES[0].dek).toMatch(/Embeddable Knowledge Verification Protocols/);
    expect(LANDING_USES[0].cta).toBe("Explore the Protocols");
    expect(LANDING_USES[0].href).toBe("/verify-protocols");
    expect(wordCount(LANDING_HERO_COPY.p1)).toBeGreaterThanOrEqual(20);
    expect(wordCount(LANDING_HERO_COPY.p2)).toBeGreaterThanOrEqual(20);

    const heroes = read("components/marketing/landing-heroes.tsx");
    expect(heroes).toContain("data-home-layers");
    expect(heroes).toContain("data-home-work-canvas");
    expect(heroes).toContain("MarketingDirectoryHero");
    expect(heroes).toContain("md:grid-cols-1");
    expect(heroes).toContain("lg:grid-cols-12");
    expect(heroes).toContain("xl:grid-cols-3");
    expect(heroes).toContain("data-home-hero-editorial");
    expect(heroes).not.toContain("data-home-hero-strip");
    expect(heroes).not.toContain("data-region-image-variants");
    expect(PLATFORM_CORE.imageSrc).toBe("/knowledge-regions.webp");
    expect(existsSync(join(ROOT, "public/knowledge-regions.webp"))).toBe(true);
    expect(LANDING_HERO_STILL).toBe("/lp-boxes/work-canvas.webp");
    expect(existsSync(join(ROOT, "public", LANDING_HERO_STILL.replace(/^\//, "")))).toBe(true);
    expect(heroes).toContain("LANDING_HERO_STILL");
    expect(heroes).toContain("aspect-video");
    expect(heroes).toContain("object-contain");
    expect(heroes).not.toContain("arch-media-wash");
    expect(heroes).not.toContain("brightness-[1.18]");

    const copy = landingHeroCopyText();
    expect(copy).toMatch(/Embeddable Knowledge Verification Protocols/);
    expect(copy).toMatch(/Explore the Protocols/);
    expect(copy).toMatch(/The Protocol Challenge/);
    expect(copy).not.toMatch(/\u2014/);
    expect(copy).not.toMatch(/hard-domain learning experiences/i);
    expect(copy).not.toMatch(/\b(skill|skills|scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i);
    expect(copy).not.toMatch(/full privacy/i);
    expect(copy).not.toMatch(/openlesson/i);
  });
});
