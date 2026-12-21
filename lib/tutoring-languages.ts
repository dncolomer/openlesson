/**
 * Tutoring languages: the languages the AI tutor can respond in.
 * This is a SUPERSET of UI locales (which only have translation files).
 * Some languages here (e.g. Catalan, Portuguese variants) are tutoring-only
 * with no UI translation.
 *
 * Spoken selectors (canvas / activity / TAP briefing) use the same full
 * allowlist so conversational TAP and TAP Learning are not narrowed when
 * Exercise TAP is present.
 */

export const tutoringLocales = [
  "en",
  "vi",
  "zh",
  "es",
  "de",
  "pl",
  "ca",
  "pt-PT",
  "pt-BR",
] as const;
export type TutoringLocale = (typeof tutoringLocales)[number];

/** Same allowlist as tutoringLocales. Used by TAP / TAP Learning spoken-language selectors. */
export const spokenLocales = tutoringLocales;
export type SpokenLocale = TutoringLocale;

export const tutoringLanguageNames: Record<TutoringLocale, string> = {
  en: "English",
  vi: "Tiếng Việt",
  zh: "中文",
  es: "Español",
  de: "Deutsch",
  pl: "Polski",
  ca: "Català",
  "pt-PT": "Portuguese (Portugal)",
  "pt-BR": "Portuguese (Brazil)",
};

export const spokenLanguageNames = tutoringLanguageNames;

function normalizeLocaleTag(locale: string): string {
  return locale.trim().replace(/_/g, "-").toLowerCase();
}

const SPOKEN_BY_NORMALIZED: Record<string, SpokenLocale> = Object.fromEntries(
  tutoringLocales.map((code) => [code.toLowerCase(), code]),
) as Record<string, SpokenLocale>;
/** Bare Portuguese (no region) follows European Portuguese. */
SPOKEN_BY_NORMALIZED.pt = "pt-PT";

/** BCP-47 tags for the Web Speech API (recognition.lang). Keys are lowercase. */
const SPEECH_BCP47_BY_LOCALE: Record<string, string> = {
  en: "en-US",
  de: "de-DE",
  es: "es-ES",
  vi: "vi-VN",
  zh: "zh-CN",
  pl: "pl-PL",
  ca: "ca-ES",
  pt: "pt-PT",
  "pt-pt": "pt-PT",
  "pt-br": "pt-BR",
};

/**
 * Map a short locale code or BCP-47 tag to a Web Speech BCP-47 tag.
 * Portuguese keeps Portugal vs Brazil (pt-PT vs pt-BR). Defaults to en-US.
 */
export function toSpeechBcp47(locale: string | null | undefined): string {
  if (!locale) return "en-US";
  const code = normalizeLocaleTag(locale);
  if (SPEECH_BCP47_BY_LOCALE[code]) return SPEECH_BCP47_BY_LOCALE[code];
  if (code === "pt-br" || code.startsWith("pt-br")) return "pt-BR";
  if (code === "pt-pt" || code.startsWith("pt-pt") || code === "pt" || code.startsWith("pt-")) {
    return "pt-PT";
  }
  if (code === "en-us" || code.startsWith("en")) return "en-US";
  if (code === "de-de" || code.startsWith("de")) return "de-DE";
  if (code === "es-es" || code.startsWith("es")) return "es-ES";
  if (code === "vi-vn" || code.startsWith("vi")) return "vi-VN";
  if (code === "zh-cn" || code.startsWith("zh")) return "zh-CN";
  if (code === "pl-pl" || code.startsWith("pl")) return "pl-PL";
  if (code === "ca-es" || code.startsWith("ca")) return "ca-ES";
  return "en-US";
}

/**
 * ISO-639-1 language code for STT APIs that reject BCP-47 (e.g. `pt` not `pt-PT`).
 * Web Speech uses {@link toSpeechBcp47} so Portugal vs Brazil is preserved.
 */
export function toTranscriptionIso6391(locale: string | null | undefined): string {
  const tag = toSpeechBcp47(locale);
  const base = tag.split("-")[0];
  return base || "en";
}

/** True when `locale` is a canonical publicly selectable spoken/tutoring language. */
export function isSpokenLocale(locale: string | null | undefined): locale is SpokenLocale {
  return !!locale && (spokenLocales as readonly string[]).includes(locale);
}

/**
 * Coerce any locale (including UI locales outside the spoken set, aliases, and
 * case variants) into a selectable spoken locale. Unknown → English.
 */
export function coerceSpokenLocale(locale: string | null | undefined): SpokenLocale {
  if (isSpokenLocale(locale)) return locale;
  if (!locale) return "en";
  return SPOKEN_BY_NORMALIZED[normalizeLocaleTag(locale)] ?? "en";
}

/**
 * Canonical spoken locale for request bodies. Empty or missing stays empty so
 * LLM helpers do not inject an English instruction when the client omitted language.
 */
export function conversationLanguageFromUnknown(value: unknown): string {
  if (value == null) return "";
  const raw = String(value).trim();
  if (!raw) return "";
  return coerceSpokenLocale(raw);
}

/**
 * Map locale code to display name for LLM prompts and selectors.
 * Falls back to English if unknown.
 */
export function getLanguageName(locale: string): string {
  return tutoringLanguageNames[coerceSpokenLocale(locale)];
}

/**
 * English meta-names for LLM instructions (models follow "Respond in Catalan"
 * more reliably than an opaque code or native endonym alone).
 */
const PROMPT_LANGUAGE_ENGLISH_NAME: Record<string, string> = {
  en: "English",
  ca: "Catalan",
  vi: "Vietnamese",
  zh: "Chinese (Mandarin)",
  es: "Spanish",
  de: "German",
  pl: "Polish",
  "pt-PT": "European Portuguese (Portugal)",
  "pt-BR": "Brazilian Portuguese",
};

function portugueseVariantInstruction(code: SpokenLocale): string {
  if (code === "pt-PT") {
    return "Write in European Portuguese as used in Portugal (pt-PT): European spelling, vocabulary, and grammar. Do not use Brazilian Portuguese (pt-BR).";
  }
  if (code === "pt-BR") {
    return "Write in Brazilian Portuguese (pt-BR): Brazilian spelling, vocabulary, and grammar. Do not use European Portuguese (pt-PT).";
  }
  return "";
}

/**
 * Pure instruction block for model-facing system prompts so Helios / TAP / openings
 * reply fully in the learner's selected conversation language.
 * Empty/unknown → empty string (model defaults to English safely).
 *
 * Covers Practice warm-up openings and starting-topic cards (title / subtitle /
 * openingQuestion) as well as live chat and exercise prompts.
 */
export function buildConversationLanguageInstruction(
  locale: string | null | undefined,
): string {
  if (locale == null || !String(locale).trim()) return "";
  const code = coerceSpokenLocale(locale);
  const localName = getLanguageName(code);
  const engName = PROMPT_LANGUAGE_ENGLISH_NAME[code] || localName;
  if (code === "en") {
    return "IMPORTANT: Respond in English throughout for every learner-visible string (practice warm-up openings, starting-topic titles/subtitles/opening questions, live questions, facilitator replies, and exercise prompts).";
  }
  const parts = [
    `IMPORTANT: The learner selected ${engName} (${localName}) as the conversation language.`,
    `Respond fully in ${engName} for every learner-visible string: practice warm-up openings, starting-topic card titles, subtitles, and opening questions, live questions, facilitator replies, and exercise prompts.`,
    `JSON field values for title, subtitle, and openingQuestion must be written in ${engName} (not English).`,
    `Do not mix English with ${engName} unless the learner explicitly asks to switch languages.`,
  ];
  const variant = portugueseVariantInstruction(code);
  if (variant) parts.push(variant);
  return parts.join(" ");
}

/** Prepend conversation-language instruction to a system (or system+task) prompt. */
export function withConversationLanguageInstruction(
  systemPrompt: string,
  locale: string | null | undefined,
): string {
  const instr = buildConversationLanguageInstruction(locale);
  const base = String(systemPrompt || "");
  if (!instr) return base;
  if (!base.trim()) return instr;
  return `${instr}\n\n${base}`;
}
