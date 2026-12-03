import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "../..");

describe("marketing footer Ink + steel palette", () => {
  it("uses the approved ground, panel, ink, muted, accent, and hairlines", () => {
    const src = readFileSync(join(ROOT, "components/Footer.tsx"), "utf8");
    expect(src).toContain('data-site-footer');
    expect(src).toContain("bg-[#0a0c10]");
    expect(src).toContain("bg-[#12151b]");
    expect(src).toContain("text-[#e8eaee]");
    expect(src).toContain("text-[#9aa3b0]");
    expect(src).toContain("hover:text-[#7fa6d6]");
    expect(src).toContain("border-[rgba(232,234,238,0.10)]");
    expect(src).not.toContain("#050a13");
    expect(src).not.toContain("#050505");
    expect(src).not.toContain("border-neutral-900");
    expect(src).not.toContain("isConsoleDark");
  });
});
