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

describe("public verification End session", () => {
  it("does not use keepalive on the results upload the End session UI awaits", () => {
    const src = readFileSync(join(ROOT, "components/VerificationFlowRunner.tsx"), "utf8");
    const start = src.indexOf("async function storeProof");
    const end = src.indexOf("\n  async function ", start + 1);
    const body = end === -1 ? src.slice(start, start + 800) : src.slice(start, end);
    expect(body).toContain("method: \"POST\"");
    expect(body).not.toContain("keepalive: true");
  });

  it("shows results when complete already saved the session and onLocalProof fails", () => {
    const src = readFileSync(
      join(ROOT, "components/verify-session/use-verify-session-flow.ts"),
      "utf8",
    );
    expect(src).toContain("sessionSaved = Boolean(complete?.ok);");
    expect(src).toContain("if (!sessionSaved) throw err;");
  });
});

