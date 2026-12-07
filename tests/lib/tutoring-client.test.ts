import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "../..");

describe("postTutoringSessionComplete", () => {
  it("does not use keepalive on the complete request the End session UI awaits", () => {
    const src = readFileSync(join(ROOT, "lib/tutoring-client.ts"), "utf8");
    const completeFn = src.slice(src.indexOf("export async function postTutoringSessionComplete"));
    const end = completeFn.indexOf("\nexport ", 1);
    const body = end === -1 ? completeFn : completeFn.slice(0, end);
    expect(body).toContain("return postTutoringJson(completePath, body);");
    expect(body).not.toMatch(/postTutoringJson\([^)]*keepalive/);
  });
});
