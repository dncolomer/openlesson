import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, beforeEach } from "vitest";
import { CANTILEVER_COMMANDS_FIXTURE } from "@/lib/extended-commands/cantilever-fixture";
import {
  CommandConfigError,
  parseProblemCommandsConfig,
  validateCommandInputs,
} from "@/lib/extended-commands/parse";
import {
  rememberInvokeSession,
  resetInvokeSessions,
  invokeExtendedCommand,
} from "@/lib/extended-commands/invoke";
import { resetCommandTraceStore, commandLimitsReached } from "@/lib/extended-commands/trace";
import { commandReviewCsv, commandReviewRows } from "@/lib/extended-commands/review";
import { heuristicCommandDraft } from "@/lib/extended-commands/authoring-draft";
import { COMMAND_TRACE_KIND } from "@/lib/extended-commands/types";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";
import { acceptProtocolPublish, emptyProtocolDraft } from "@/lib/product-flow";
import { ILE_WORK_CANVAS_POW_ACTIONS } from "@/lib/work-canvas/work-canvas-pow";
import { POW_CATALOG_VERSION } from "@/lib/pow-catalog";

const ROOT = join(__dirname, "../..");

function invokeRequest(body: unknown, headers?: Record<string, string>) {
  return {
    headers: {
      get(name: string) {
        return headers?.[name.toLowerCase()] ?? headers?.[name] ?? null;
      },
    },
    body,
  };
}

describe("Extended Commands host (canvas schema, OpenLesson persist/invoke)", () => {
  beforeEach(() => {
    resetInvokeSessions();
    resetCommandTraceStore();
  });

  it("treats missing commands as today and rejects invalid shapes in strict mode", () => {
    expect(parseProblemCommandsConfig(null)).toBeNull();
    expect(parseProblemCommandsConfig({ commands: [] })).toBeNull();
    expect(emptyProtocolDraft().commands).toBeNull();
    const accepted = acceptProtocolPublish({
      ...emptyProtocolDraft(),
      name: "Limits",
      challenge: "Limits",
    });
    expect(accepted.ok).toBe(true);
    if (accepted.ok) expect(accepted.commands).toBeNull();
    expect(() =>
      parseProblemCommandsConfig({ commands: [{ name: "Bad", label: "x", handler: { kind: "record" }, inputs: [] }] }, { strict: true }),
    ).toThrow(CommandConfigError);
  });

  it("parses the university cantilever fixture", () => {
    const config = parseProblemCommandsConfig(CANTILEVER_COMMANDS_FIXTURE, { strict: true });
    expect(config?.commands.map((row) => row.name)).toEqual([
      "submit_design_values",
      "note_assumption",
      "mark_ready_for_review",
    ]);
    const def = config!.commands[0]!;
    const bad = validateCommandInputs(def.inputs, { length_m: 0, point_load_n: 10, section: "rect_20x40" });
    expect(bad.ok).toBe(false);
    const ok = validateCommandInputs(def.inputs, {
      length_m: 2.4,
      point_load_n: 800,
      section: "rect_20x40",
    });
    expect(ok.ok).toBe(true);
  });

  it("persists optional commands next to the protocol seed", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-commands",
      topic: "Cantilever beam",
      commands: CANTILEVER_COMMANDS_FIXTURE,
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    expect(created.flow.commands?.commands[0]?.name).toBe("submit_design_values");
  });

  it("invokes record with CSRF, idempotency, bounds, and private trace", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-invoke",
      topic: "Cantilever beam",
      commands: CANTILEVER_COMMANDS_FIXTURE,
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const claimed = await runVerificationCommand({
      type: "claim",
      flowId: created.flow.id,
      identity: "ada@school.edu",
    });
    expect(claimed.ok).toBe(true);
    expect(claimed.sessionId).toBeTruthy();
    rememberInvokeSession({
      id: String(claimed.sessionId),
      identity: "ada@school.edu",
      verifyFlowId: created.flow.id,
      privateToken: claimed.privateToken ?? "tok",
    });

    const cross = await invokeExtendedCommand({
      request: invokeRequest({}, { "sec-fetch-site": "cross-site" }),
      body: {},
    });
    expect("error" in cross).toBe(true);

    const body = {
      session_id: claimed.sessionId,
      private_token: claimed.privateToken,
      command: "submit_design_values",
      invocation_id: "inv-1",
      board_id: "board-1",
      actor: { id: "ada@school.edu", label: "Ada" },
      inputs: { length_m: 2.4, point_load_n: 800, section: "rect_20x40" },
    };
    const first = await invokeExtendedCommand({
      request: invokeRequest(body, { "sec-fetch-site": "same-origin" }),
      body,
    });
    expect("response" in first).toBe(true);
    if (!("response" in first)) return;
    expect(first.response.status).toBe("ok");
    expect(first.response.trace_seq).toBeGreaterThanOrEqual(1);
    expect(first.response.invocation_id).toBe("inv-1");

    const replay = await invokeExtendedCommand({
      request: invokeRequest(body, { "sec-fetch-site": "same-origin" }),
      body,
    });
    expect("response" in replay).toBe(true);
    if ("response" in replay) {
      expect(replay.response.trace_seq).toBe(first.response.trace_seq);
    }

    const invalid = await invokeExtendedCommand({
      request: invokeRequest({
        ...body,
        invocation_id: "inv-2",
        inputs: { length_m: 0, point_load_n: 800, section: "rect_20x40" },
      }),
      body: {
        ...body,
        invocation_id: "inv-2",
        inputs: { length_m: 0, point_load_n: 800, section: "rect_20x40" },
      },
    });
    expect("response" in invalid).toBe(true);
    if ("response" in invalid) expect(invalid.response.status).toBe("invalid_input");
  });

  it("enforces maxInvocations without writing canvas or embeddings kinds", () => {
    const limited = commandLimitsReached(
      [
        {
          kind: COMMAND_TRACE_KIND,
          seq: 1,
          trace_id: "a",
          participant_id: "p",
          actor: { id: "p" },
          command: "once",
          command_version: 1,
          inputs: {},
          output: {},
          status: "ok",
          server_time: new Date().toISOString(),
          duration_ms: 1,
        },
      ],
      "once",
      { maxInvocations: 1 },
    );
    expect(limited).toBe("limit_reached");
    expect(ILE_WORK_CANVAS_POW_ACTIONS).not.toContain("command_invocation");
    expect(POW_CATALOG_VERSION).toBe("pow-v1");
  });

  it("exports professor review CSV", () => {
    const rows = commandReviewRows(
      [
        {
          kind: COMMAND_TRACE_KIND,
          seq: 3,
          trace_id: "inv-9",
          participant_id: "ada",
          actor: { id: "ada", label: "Ada" },
          command: "note_assumption",
          command_version: 1,
          inputs: { assumption: "small deflection" },
          output: { recorded: true },
          status: "ok",
          server_time: "2026-12-13T10:00:00.000Z",
          duration_ms: 12,
        },
      ],
      CANTILEVER_COMMANDS_FIXTURE,
    );
    const csv = commandReviewCsv(rows);
    expect(csv).toContain("invocation_id");
    expect(csv).toContain("inv-9");
    expect(csv).toContain("Note an assumption");
  });

  it("drafts canvas-schema JSON; cantilever stays a fixture", () => {
    const drafted = heuristicCommandDraft({ title: "Steel cantilever", problem: "A cantilever beam" });
    expect(drafted.commands[0]?.name).toBe("submit_design_values");
    const generic = heuristicCommandDraft({ title: "Bayes", problem: "A medical test" });
    expect(generic.commands[0]?.name).toBe("record_attempt_notes");
    expect(JSON.stringify(generic)).not.toMatch(/lorem/i);
  });

  it("keeps command UI in unsys-canvas, not a host sidebar", () => {
    expect(existsSync(join(ROOT, "components/extended-commands"))).toBe(false);
    expect(existsSync(join(ROOT, "lib/unsys-canvas/extended-commands-ui.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "lib/unsys-canvas/extended-commands-schema.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "lib/unsys-canvas/unsys-canvas-presence.ts"))).toBe(false);
    const host = readFileSync(join(ROOT, "components/unsys-canvas/unsys-canvas-host.tsx"), "utf8");
    expect(host).toContain("commandsConfig");
    expect(host).toContain("commandBridge");
    expect(host).toContain("hostCanvasPresence");
    expect(host).toContain("commands={mergedCommands}");
    expect(host).toContain("restrictBuiltinCatalog");
    const types = readFileSync(join(ROOT, "lib/extended-commands/types.ts"), "utf8");
    expect(types).toContain('from "unsys-canvas"');
    expect(types).toContain('from "unsys-canvas/core"');
    expect(types).toContain("FieldSpec");
    expect(types).toContain("CommandDef");
    expect(types).toContain("ProblemCommandsConfig");
  });
});
