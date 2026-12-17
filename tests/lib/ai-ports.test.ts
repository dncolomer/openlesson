import { afterEach, describe, expect, it } from "vitest";
import { getChatConfig, chatCompletionsUrl } from "@/lib/ai/chat";
import { getProviderInfo } from "@/lib/xai-client";
import { parseFlowArtifacts } from "@/lib/protocols/flow-artifacts";
import { readRepo } from "../helpers/surface-source";

describe("protocol file ids", () => {
  it("ignores leftover protocol file ids", () => {
    expect(
      parseFlowArtifacts([
        {
          name: "brief.pdf",
          mime_type: "application/pdf",
          file_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        },
      ]),
    ).toEqual([]);
  });

  it("keeps xAI request context free of Node version probes", () => {
    expect(readRepo("lib/xai-context.ts")).not.toContain("process.versions");
  });
});

describe("Chat config", () => {
  const envKeys = [
    "AI_BASE_URL",
    "AI_API_KEY",
    "AI_MODEL",
    "XAI_API_KEY",
  ] as const;
  const snapshot = Object.fromEntries(
    envKeys.map((key) => [key, process.env[key]]),
  );

  afterEach(() => {
    for (const key of envKeys) {
      const value = snapshot[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("defaults to xAI chat completions when AI_* is unset", () => {
    delete process.env.AI_BASE_URL;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;
    process.env.XAI_API_KEY = "xai-test-key";
    const cfg = getChatConfig();
    expect(cfg.baseURL).toBe("https://api.x.ai/v1");
    expect(cfg.apiKey).toBe("xai-test-key");
    expect(cfg.model).toBe("grok-4.5");
    expect(chatCompletionsUrl()).toBe("https://api.x.ai/v1/chat/completions");
    const info = getProviderInfo();
    expect(info.provider).toBe("xai");
    expect(info.hasXAIKey).toBe(true);
    expect(info.chatUrl).toBe("https://api.x.ai/v1/chat/completions");
  });

  it("reads OpenAI-compatible AI_BASE_URL / AI_API_KEY / AI_MODEL", () => {
    process.env.AI_BASE_URL = "http://localhost:11434/v1/";
    process.env.AI_API_KEY = "ollama";
    process.env.AI_MODEL = "llama3";
    const cfg = getChatConfig();
    expect(cfg.baseURL).toBe("http://localhost:11434/v1");
    expect(cfg.apiKey).toBe("ollama");
    expect(cfg.model).toBe("llama3");
    expect(getProviderInfo().provider).toBe("openai-compatible");
    expect(getProviderInfo().defaultModel).toBe("llama3");
  });
});
