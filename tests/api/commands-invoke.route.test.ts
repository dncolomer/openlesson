import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/v3/commands/invoke/route";
import { POST as POST_ALIAS } from "@/app/api/commands/invoke/route";
import { POST as POST_DRAFT } from "@/app/api/authoring/draft/route";
import { CANTILEVER_COMMANDS_FIXTURE } from "@/lib/extended-commands/cantilever-fixture";
import { rememberInvokeSession, resetInvokeSessions } from "@/lib/extended-commands/invoke";
import { resetCommandTraceStore } from "@/lib/extended-commands/trace";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

describe("POST /api/v3/commands/invoke", () => {
  beforeEach(() => {
    resetInvokeSessions();
    resetCommandTraceStore();
  });

  it("shares the alias route and refuses cross-site fetches", async () => {
    expect(POST_ALIAS).toBe(POST);
    const refused = await POST(
      new NextRequest("http://localhost/api/v3/commands/invoke", {
        method: "POST",
        headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
        body: JSON.stringify({ command: "x" }),
      }),
    );
    expect(refused.status).toBe(403);
  });

  it("runs a cantilever record command for a claimed session", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-route",
      topic: "Cantilever",
      commands: CANTILEVER_COMMANDS_FIXTURE,
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const claimed = await runVerificationCommand({
      type: "claim",
      flowId: created.flow.id,
      identity: "bev@school.edu",
    });
    rememberInvokeSession({
      id: String(claimed.sessionId),
      identity: "bev@school.edu",
      verifyFlowId: created.flow.id,
      privateToken: claimed.privateToken ?? "tok",
    });
    const res = await POST(
      new NextRequest("http://localhost/api/v3/commands/invoke", {
        method: "POST",
        headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
        body: JSON.stringify({
          session_id: claimed.sessionId,
          private_token: claimed.privateToken,
          command: "mark_ready_for_review",
          invocation_id: "ready-1",
          board_id: "b1",
          actor: { id: "bev@school.edu" },
          inputs: {},
        }),
      }),
    );
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.status).toBe("ok");
    expect(payload.invocation_id).toBe("ready-1");
  });
});

describe("POST /api/authoring/draft", () => {
  it("returns canvas-schema JSON for a problem", async () => {
    const res = await POST_DRAFT(
      new NextRequest("http://localhost/api/authoring/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Bayes", problem: "A medical test is 99% accurate." }),
      }),
    );
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.commands.commands[0].name).toBe("record_attempt_notes");
    expect(payload.source).toBe("heuristic");
  });
});
