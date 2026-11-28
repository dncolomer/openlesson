import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as POST_CANVAS } from "@/app/api/verify/session/canvas/route";
import { POST as POST_SPEECH } from "@/app/api/verify/session/speech/route";
import { POST as POST_IDLE } from "@/app/api/verify/session/idle/route";
import { POST as POST_TRACE } from "@/app/api/verify/session/trace/route";

describe("verify session PoW upload routes validation", () => {
  it("validates required fields via Zod across canvas, speech, idle, and trace routes", async () => {
    const req = (url: string, body: unknown) =>
      new NextRequest(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    expect((await POST_CANVAS(req("http://localhost/api/verify/session/canvas", {}))).status).toBe(400);
    expect(
      (
        await POST_CANVAS(
          req("http://localhost/api/verify/session/canvas", { tapSessionId: "s-1" }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST_SPEECH(
          req("http://localhost/api/verify/session/speech", {
            tapSessionId: "s-1",
            event: "invalid",
          }),
        )
      ).status,
    ).toBe(400);
    expect((await POST_IDLE(req("http://localhost/api/verify/session/idle", {}))).status).toBe(400);
    expect(
      (
        await POST_TRACE(
          req("http://localhost/api/verify/session/trace", {
            tapSessionId: "s-1",
            traceType: "system3",
            action: "send",
          }),
        )
      ).status,
    ).toBe(400);
  });
});
