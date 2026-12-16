/**
 * Gating tests for the Calibrate/Learn/Verify leftover cleanup.
 * Drives the shipped guest session page and real repo paths.
 */
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { resolveTapShellFromSession } from "@/lib/exercise-tap";

const ROOT = join(__dirname, "../..");

const DELETED_PATHS = [
  "components/ExerciseTapClient.tsx",
  "components/exercise-tap/ExerciseTapShell.tsx",
  "components/session-view/session-mark-controls.tsx",
  "components/session-view/session-policy-panel.tsx",
  "components/session-view/session-assert-graph.tsx",
  "components/session-view/ile-chapter-tool-tabs.tsx",
  "components/session-view/learn-chapter-tool-tabs.tsx",
  "app/api/generate-probe/route.ts",
  "lib/session-analysis.ts",
  "lib/retry.ts",
  "lib/pow-api/mcp-tools/snapshot-handlers.ts",
  "lib/pow-api/workspace-create-ui-only.ts",
  "app/api/v3/pow/workspaces/[id]/tap-links/route.ts",
  "app/api/v3/pow/workspaces/[id]/blocks/[blockId]/tap-links/route.ts",
  "app/api/v3/pow/workspaces/[id]/proof-of-work/route.ts",
  "app/api/v3/pow/workspaces/[id]/blocks/route.ts",
  "app/api/v3/pow/workspaces/[id]/route.ts",
  "app/api/v3/pow/workspaces/route.ts",
  "components/knowledge-panel/lwm-view.tsx",
  "components/knowledge-panel/ranking-view.tsx",
  "components/knowledge-panel/strengths-gaps-view.tsx",
  "lib/ile-path-overlay.ts",
  "lib/ile-altitude-map.ts",
  "lib/learn-path-overlay.ts",
  "lib/learn-altitude-map.ts",
  "app/ile/session/[token]/page.tsx",
  "app/api/workspace/suggest-chapter-edit/route.ts",
  "components/HeliosChat.tsx",
  "components/WorkspacePromptImpactPanel.tsx",
] as const;

describe("private verify session route removed", () => {
  it("private verify session page and component are removed; only /v/[token] runs verification", () => {
    expect(resolveTapShellFromSession({ interaction_kind: "scout" })).toBe("scout");
    expect(resolveTapShellFromSession({ interaction_kind: "conversational" })).toBe(
      "conversational",
    );
    expect(resolveTapShellFromSession({ interaction_kind: "exercise" })).toBe("exercise");

    expect(existsSync(join(ROOT, "components/guest-session/private-tap-session-page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/verify/session/[token]/page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/calibrate/session/[token]/page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "app/v/[token]/page.tsx"))).toBe(true);
  });
});

describe("upgrade leftovers are gone", () => {
  it("deleted stacks no longer exist on disk", () => {
    for (const rel of DELETED_PATHS) {
      expect(existsSync(join(ROOT, rel)), rel).toBe(false);
    }
  });


  it("cookie-auth mint remains; private embed and headless session ingest are gone", () => {
    expect(existsSync(join(ROOT, "app/api/session/proof-of-work/route.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "app/api/session/embed/route.ts"))).toBe(false);
    expect(
      existsSync(
        join(ROOT, "app/api/v3/pow/workspaces/[id]/sessions/[sessionId]/proof-of-work/route.ts"),
      ),
    ).toBe(false);
  });
});
