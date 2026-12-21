import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildVerificationFlowChatSystemPrompt,
  buildVerificationFlowChatUserMessage,
} from "@/lib/protocols/verification-flow-chat";
import { emptyTapWorkCanvasScene } from "@/lib/verify-session/verify-session-canvas";

const ROOT = join(__dirname, "../..");

describe("verification flow canvas chat", () => {
  it("grounds the public chat prompt in the flow topic and the live board", () => {
    const system = buildVerificationFlowChatSystemPrompt("Limits");
    expect(system).toContain("Limits");
    expect(system).toMatch(/Work canvas/i);
    expect(system).toMatch(/JSON/);

    const user = buildVerificationFlowChatUserMessage({
      thought: "Define the selected mark.",
      messages: [{ role: "assistant", content: "What is a limit?" }],
      workCanvasScene: emptyTapWorkCanvasScene(),
      workspaceTitle: "Limits",
    });
    expect(user).toContain("Define the selected mark.");
    expect(user).toContain("What is a limit?");
    expect(user).toContain("SESSION");
    expect(user).toContain("Limits");

    const command = buildVerificationFlowChatUserMessage({
      thought: "List the distinct concepts.",
      workCanvasScene: emptyTapWorkCanvasScene(),
      workspaceTitle: "Limits",
      canvasAskKind: "concepts",
    });
    expect(command).toContain("List the distinct concepts.");
    expect(command).not.toContain("SESSION");
  });

  it("ships a public chat route that calls xAI instead of echoing the command", () => {
    const routePath = join(ROOT, "app/api/verification-flow/public/[token]/chat/route.ts");
    expect(existsSync(routePath)).toBe(true);
    const route = readFileSync(routePath, "utf8");
    expect(route).toContain("callXai");
    expect(route).toContain("ileSessionChatCanvasReply");
    expect(route).toContain("getVerificationFlowByToken");
    expect(route).toContain("conversationLanguageFromUnknown");
    expect(route).toContain("withConversationLanguageInstruction");
    const flow = readFileSync(join(ROOT, "components/verify-session/use-verify-session-flow.ts"), "utf8");
    expect(flow).not.toContain(
      "return { text: input.prompt, elements: null, origin: null, raw: input.prompt }",
    );
  });
});
