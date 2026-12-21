import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spokenLocaleSchema } from "@/lib/schemas/verify-session";
import {
  buildConversationLanguageInstruction,
  coerceSpokenLocale,
  conversationLanguageFromUnknown,
  isSpokenLocale,
  spokenLocales,
  toSpeechBcp47,
  toTranscriptionIso6391,
  tutoringLocales,
  withConversationLanguageInstruction,
} from "@/lib/tutoring-languages";

describe("spoken locale allowlist", () => {
  it("keeps existing languages and adds both Portuguese variants", () => {
    expect(tutoringLocales).toEqual([
      "en",
      "vi",
      "zh",
      "es",
      "de",
      "pl",
      "ca",
      "pt-PT",
      "pt-BR",
    ]);
    expect(spokenLocales).toBe(tutoringLocales);
    expect(isSpokenLocale("en")).toBe(true);
    expect(isSpokenLocale("ca")).toBe(true);
    expect(isSpokenLocale("pt-PT")).toBe(true);
    expect(isSpokenLocale("pt-BR")).toBe(true);
    expect(isSpokenLocale("pt")).toBe(false);
    expect(isSpokenLocale("pt-pt")).toBe(false);
  });

  it("validates canonical pt-PT and pt-BR with the shared schema", () => {
    expect(spokenLocaleSchema.safeParse("pt-PT").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("pt-BR").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("en").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("ca").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("pt").success).toBe(false);
    expect(spokenLocaleSchema.safeParse("pt-pt").success).toBe(false);
  });

  it("coerces aliases and case variants without collapsing Brazil into Portugal", () => {
    expect(coerceSpokenLocale("pt-PT")).toBe("pt-PT");
    expect(coerceSpokenLocale("pt-BR")).toBe("pt-BR");
    expect(coerceSpokenLocale("pt-pt")).toBe("pt-PT");
    expect(coerceSpokenLocale("pt-br")).toBe("pt-BR");
    expect(coerceSpokenLocale("pt_BR")).toBe("pt-BR");
    expect(coerceSpokenLocale("pt")).toBe("pt-PT");
    expect(coerceSpokenLocale("ca")).toBe("ca");
    expect(coerceSpokenLocale("fr")).toBe("en");
    expect(conversationLanguageFromUnknown("pt-br")).toBe("pt-BR");
    expect(conversationLanguageFromUnknown("")).toBe("");
    expect(conversationLanguageFromUnknown(null)).toBe("");
  });

  it("canvas and activity language selectors consume the shared spoken allowlist", () => {
    const briefing = readFileSync(join(process.cwd(), "components/TapBriefingConfig.tsx"), "utf8");
    expect(briefing).toContain("spokenLocales.map");
    expect(briefing).toContain("spokenLanguageNames[locale]");
    const welcome = readFileSync(
      join(process.cwd(), "components/session-view/session-welcome-modal.tsx"),
      "utf8",
    );
    expect(welcome).toContain("TapBriefingConfig");
    expect(welcome).toContain("conversationLanguage={tutoringLanguage}");
  });
});

describe("speech transcription mapping", () => {
  it("passes BCP-47 pt-PT and pt-BR to Web Speech and ISO-639-1 pt when a provider only accepts it", () => {
    expect(toSpeechBcp47("pt-PT")).toBe("pt-PT");
    expect(toSpeechBcp47("pt-BR")).toBe("pt-BR");
    expect(toSpeechBcp47("pt-pt")).toBe("pt-PT");
    expect(toSpeechBcp47("pt-br")).toBe("pt-BR");
    expect(toSpeechBcp47("pt")).toBe("pt-PT");
    expect(toSpeechBcp47("en")).toBe("en-US");
    expect(toSpeechBcp47("ca")).toBe("ca-ES");
    expect(toSpeechBcp47(null)).toBe("en-US");
    expect(toTranscriptionIso6391("pt-PT")).toBe("pt");
    expect(toTranscriptionIso6391("pt-BR")).toBe("pt");
    expect(toTranscriptionIso6391("en")).toBe("en");
  });
});

describe("LLM conversation-language instructions", () => {
  it("distinguishes European Portuguese from Brazilian Portuguese", () => {
    const ptPt = buildConversationLanguageInstruction("pt-PT");
    const ptBr = buildConversationLanguageInstruction("pt-BR");
    expect(ptPt).toMatch(/European Portuguese \(Portugal\)/);
    expect(ptPt).toContain("pt-PT");
    expect(ptPt).toMatch(/Do not use Brazilian Portuguese \(pt-BR\)/);
    expect(ptBr).toMatch(/Brazilian Portuguese/);
    expect(ptBr).toContain("pt-BR");
    expect(ptBr).toMatch(/Do not use European Portuguese \(pt-PT\)/);
    expect(ptPt).not.toEqual(ptBr);
    expect(withConversationLanguageInstruction("Base prompt.", "pt-br")).toContain(
      "Brazilian Portuguese",
    );
    expect(withConversationLanguageInstruction("Base prompt.", "pt-br").startsWith("IMPORTANT:")).toBe(
      true,
    );
    expect(buildConversationLanguageInstruction("")).toBe("");
  });
});
