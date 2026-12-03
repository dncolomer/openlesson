import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LANDING_HERO_STILL } from "@/lib/marketing/landing-variants";
import { PLATFORM_CORE } from "@/lib/marketing/platform";
import { VERIFICATION_PLATFORM_COPY } from "@/lib/marketing/verification-product";
import { SCIENCE_HUB_COPY } from "@/lib/science/hub";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function publicFile(src: string): string {
  return join(ROOT, "public", src.replace(/^\//, ""));
}

describe("approved marketing diagrams", () => {
  it("points every slot at the web-optimized replacements and files exist", () => {
    expect(LANDING_HERO_STILL).toBe("/lp-boxes/work-canvas.webp");
    expect(SCIENCE_HUB_COPY.fepImageSrc).toBe("/science/proof-of-work.webp");
    expect(PLATFORM_CORE.imageSrc).toBe("/knowledge-regions.webp");
    expect(VERIFICATION_PLATFORM_COPY.imageSrc).toBe("/knowledge-regions.webp");
    expect(SCIENCE_HUB_COPY.embeddingImageSrc).toBe("/science/embedding-space.webp");
    expect(SCIENCE_HUB_COPY.unsysImageSrc).toBe("/science/uncertainty-model.webp");

    for (const src of [
      LANDING_HERO_STILL,
      SCIENCE_HUB_COPY.fepImageSrc,
      PLATFORM_CORE.imageSrc,
      SCIENCE_HUB_COPY.embeddingImageSrc,
      SCIENCE_HUB_COPY.unsysImageSrc,
    ]) {
      expect(existsSync(publicFile(src)), src).toBe(true);
    }

    expect(existsSync(join(ROOT, "public/lp-boxes/hero3.jpg"))).toBe(false);
    expect(existsSync(join(ROOT, "public/regions1.png"))).toBe(false);
    expect(existsSync(join(ROOT, "public/science/proof-of-work.jpg"))).toBe(false);
    expect(existsSync(join(ROOT, "public/science/embedding.jpg"))).toBe(false);
    expect(existsSync(join(ROOT, "public/science/unsys-model.webp"))).toBe(false);
  });

  it("renders diagrams with object-contain on ink ground and no aesthetic overlay", () => {
    const plate = read("components/marketing/MarketingChrome.tsx");
    expect(plate).toContain('fit === "contain"');
    expect(plate).toContain("object-contain object-center");
    expect(plate).toContain("arch-media-wash");

    const heroes = read("components/marketing/landing-heroes.tsx");
    expect(heroes).toContain('fit="contain"');
    expect(heroes).toContain("object-contain object-center");
    expect(heroes).not.toContain("arch-media-wash");

    const inspect = read("components/science/UncertaintyModelInspect.tsx");
    expect(inspect).toContain('fit="contain"');
    expect(inspect).toContain("data-uncertainty-model-open");
    expect(inspect).toContain("data-uncertainty-model-inspect");

    expect(read("app/science/page.tsx")).toContain('fit="contain"');
    expect(read("app/verify-protocols/page.tsx")).toContain('fit="contain"');
  });
});
