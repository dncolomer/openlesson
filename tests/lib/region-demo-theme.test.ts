import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  REGION_DEMO_THEME_STORAGE_KEY,
  classDriftPalette,
  parseRegionDemoTheme,
  regionFigurePalette,
  resolveInitialRegionDemoTheme,
  toggleRegionDemoTheme,
} from "@/lib/demo/region-theme";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("public demo region theme toggle and resolution", () => {
  it("parses light, dark, and black theme values", () => {
    expect(parseRegionDemoTheme("light")).toBe("light");
    expect(parseRegionDemoTheme("LIGHT")).toBe("light");
    expect(parseRegionDemoTheme("dark")).toBe("dark");
    expect(parseRegionDemoTheme("black")).toBe("dark");
    expect(parseRegionDemoTheme("system")).toBeNull();
    expect(parseRegionDemoTheme("")).toBeNull();
    expect(parseRegionDemoTheme(null)).toBeNull();
  });

  it("prefers URL theme, then localStorage, then prefers-color-scheme", () => {
    expect(
      resolveInitialRegionDemoTheme({
        urlTheme: "light",
        storedTheme: "dark",
        prefersDark: true,
      }),
    ).toBe("light");

    expect(
      resolveInitialRegionDemoTheme({
        urlTheme: null,
        storedTheme: "light",
        prefersDark: true,
      }),
    ).toBe("light");

    expect(
      resolveInitialRegionDemoTheme({
        urlTheme: null,
        storedTheme: null,
        prefersDark: false,
      }),
    ).toBe("light");

    expect(
      resolveInitialRegionDemoTheme({
        urlTheme: null,
        storedTheme: null,
        prefersDark: true,
      }),
    ).toBe("dark");
  });

  it("toggles cleanly between light and dark modes", () => {
    expect(toggleRegionDemoTheme("dark")).toBe("light");
    expect(toggleRegionDemoTheme("light")).toBe("dark");
    expect(REGION_DEMO_THEME_STORAGE_KEY).toBe("unsys-region-demo-theme");
  });

  it("provides distinct light and dark palettes for both the region map and class drift", () => {
    const lightFig = regionFigurePalette("light");
    const darkFig = regionFigurePalette("dark");
    expect(lightFig.diskFill).not.toBe(darkFig.diskFill);
    expect(lightFig.badgeFill).not.toBe(darkFig.badgeFill);
    expect(lightFig.pointCohort).not.toBe(darkFig.pointCohort);

    const lightDrift = classDriftPalette("light");
    const darkDrift = classDriftPalette("dark");
    expect(lightDrift.background).not.toBe(darkDrift.background);
    expect(lightDrift.medianStroke).not.toBe(darkDrift.medianStroke);
    expect(lightDrift.flagColorsByLabel["S-142"]).not.toBe(darkDrift.flagColorsByLabel["S-142"]);
  });

  it("wires the theme toggle, URL params, and scoped CSS into leftover standalone region chrome", () => {
    expect(read("app/demo/region/[slug]/page.tsx")).toContain("PUBLIC_DEMO_HUB_PATH");
    expect(read("app/demo/region/[slug]/page.tsx")).not.toContain("parseRegionDemoTheme");

    const visual = read("components/product-flow/knowledge-region-page.tsx");
    expect(visual).toContain("data-region-theme={demoTheme}");
    expect(visual).toContain("REGION_DEMO_THEME_STORAGE_KEY");

    const dashboard = read("components/demo/public-region-demo-dashboard.tsx");
    expect(dashboard).toContain("Readings");
    expect(dashboard).not.toContain("Three readings");
    expect(dashboard).toContain("data-knowledge-region-theme-toggle");
    expect(dashboard).toContain('data-knowledge-region-theme-option="light"');
    expect(dashboard).toContain('data-knowledge-region-theme-option="dark"');

    const css = read("app/demo-region-theme.css");
    expect(css).toContain("[data-three-readings-tablist]");
    expect(css).toContain(".three-readings-tab[aria-selected=\"true\"]");
    expect(css).toContain('[data-public-knowledge-region-shell][data-region-theme="light"]');
    expect(css).toContain(
      '[data-hosted-appearance="light"] [data-public-knowledge-region-shell]:not([data-region-theme="dark"])',
    );
    expect(read("app/globals.css")).toContain("./demo-region-theme.css");
  });
});
