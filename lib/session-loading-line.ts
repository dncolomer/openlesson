/**
 * One calm line for learner loading screens: an optional author hook, a
 * curated topic hook, or a short attributed quote. No model call, no tips.
 */
export type SessionLoadingLineKind = "hook" | "quote";

export type SessionLoadingLine = {
  kind: SessionLoadingLineKind;
  text: string;
  attribution: string | null;
};

export type SessionLoadingLineInput = {
  /** Explicit hook string, or a settings-like object that may hold one. */
  hook?: unknown;
  settings?: unknown;
  title?: string | null;
  name?: string | null;
  topic?: string | null;
  description?: string | null;
  /** Extra searchable text (question stems, and so on). */
  haystack?: string | null;
  locale?: string | null;
  /** Stable seed so the fallback quote does not flicker. */
  seed?: string | null;
};

const HOOK_KEYS = [
  "curiosityHook",
  "curiosity_hook",
  "loadingHook",
  "loading_hook",
] as const;

const MAX_HOOK_CHARS = 280;

export type SessionLoadingLocale = "en" | "pt";

export type TopicHookId =
  | "probability"
  | "algebra"
  | "calculus"
  | "physics"
  | "programming"
  | "geometry"
  | "numberTheory"
  | "chemistry"
  | "biology"
  | "mathematics";

type Localized = Record<SessionLoadingLocale, string>;

type TopicHook = {
  id: TopicHookId;
  keywords: readonly string[];
  text: Localized;
};

/**
 * Short curiosity hooks, matched by keywords in the flow title or
 * description. Portuguese keywords are included for Universidade Aberta.
 */
export const SESSION_TOPIC_HOOKS: readonly TopicHook[] = [
  {
    id: "probability",
    keywords: [
      "probability",
      "chance",
      "random",
      "bayes",
      "monty",
      "statistics",
      "statistical",
      "conditional",
      "combinator",
      "bernoulli",
      "binomial",
      "probabilidade",
      "aleator",
      "estatist",
      "condicional",
      "combinator",
      "acaso",
      "sorteio",
    ],
    text: {
      en: "In 1990 thousands of readers, mathematicians included, wrote in to insist the Monty Hall answer was wrong.",
      pt: "Em 1990, milhares de leitores — incluindo matemáticos — escreveram a insistir que a resposta do problema de Monty Hall estava errada.",
    },
  },
  {
    id: "calculus",
    keywords: [
      "calculus",
      "derivative",
      "integral",
      "differential",
      "infinitesim",
      "calculo",
      "derivada",
      "integral",
      "infinitesimal",
    ],
    text: {
      en: "Newton and Leibniz found calculus independently — and then spent years arguing over who was first.",
      pt: "Newton e Leibniz chegaram ao cálculo de forma independente — e depois passaram anos a discutir quem tinha sido o primeiro.",
    },
  },
  {
    id: "algebra",
    keywords: [
      "algebra",
      "equation",
      "polynomial",
      "quadratic",
      "factorization",
      "algebra",
      "equacao",
      "equaçao",
      "polinom",
      "quadratic",
      "fatorac",
    ],
    text: {
      en: "The equals sign was invented in 1557 by Robert Recorde, who was tired of writing “is equal to” again and again.",
      pt: "O sinal de igual foi inventado em 1557 por Robert Recorde, que estava cansado de escrever “é igual a” vezes sem conta.",
    },
  },
  {
    id: "physics",
    keywords: [
      "physics",
      "gravity",
      "quantum",
      "relativity",
      "electromagn",
      "kinematics",
      "momentum",
      "photon",
      "newtonian",
      "fisica",
      "gravidade",
      "quantic",
      "relatividade",
      "cinematica",
    ],
    text: {
      en: "Einstein began general relativity with a thought: a person in free fall does not feel their own weight.",
      pt: "Einstein começou a relatividade geral com um pensamento: uma pessoa em queda livre não sente o próprio peso.",
    },
  },
  {
    id: "programming",
    keywords: [
      "programming",
      "program",
      "coding",
      "algorithm",
      "python",
      "javascript",
      "software",
      "debug",
      "compiler",
      "source code",
      "programac",
      "algoritm",
      "codigo",
      "depurac",
    ],
    text: {
      en: "The first computer bug was a real moth, taped into a logbook at Harvard in 1947.",
      pt: "O primeiro bug de computador foi uma traça de verdade, colada num caderno de registo em Harvard, em 1947.",
    },
  },
  {
    id: "geometry",
    keywords: [
      "geometry",
      "triangle",
      "circle",
      "pythagoras",
      "pythagorean",
      "euclid",
      "polygon",
      "cosine",
      "geometria",
      "triangulo",
      "circulo",
      "pitagoras",
      "euclides",
      "poligono",
    ],
    text: {
      en: "The Pythagorean theorem has been proved in hundreds of ways — including one by a U.S. president.",
      pt: "O teorema de Pitágoras já foi demonstrado de centenas de maneiras — incluindo uma por um presidente dos Estados Unidos.",
    },
  },
  {
    id: "numberTheory",
    keywords: [
      "prime",
      "goldbach",
      "fermat",
      "number theory",
      "modular",
      "numeros primos",
      "teoria dos numeros",
    ],
    text: {
      en: "Every even integer greater than 2 seems to be the sum of two primes. Nobody has proved it, and nobody has found a counterexample.",
      pt: "Todo o inteiro par maior do que 2 parece ser a soma de dois primos. Ninguém o provou, e ninguém encontrou um contraexemplo.",
    },
  },
  {
    id: "chemistry",
    keywords: [
      "chemistry",
      "molecule",
      "periodic",
      "mendeleev",
      "chemical",
      "atom",
      "quimica",
      "molecula",
      "periodica",
      "reacao",
      "reaccao",
    ],
    text: {
      en: "Mendeleev left gaps in his periodic table for elements that had not been discovered yet — and later they showed up, with the properties he had guessed.",
      pt: "Mendeleev deixou espaços vazios na tabela periódica para elementos ainda não descobertos — e mais tarde eles apareceram, com as propriedades que ele tinha previsto.",
    },
  },
  {
    id: "biology",
    keywords: [
      "biology",
      "evolution",
      "organism",
      "species",
      "darwin",
      "cell",
      "genome",
      "dna",
      "biologia",
      "celula",
      "evolucao",
      "organismo",
      "especie",
    ],
    text: {
      en: "Most of the cells in your body are replaced many times over a lifetime, yet you remain you.",
      pt: "A maior parte das células do seu corpo é substituída muitas vezes ao longo da vida, e mesmo assim continua a ser você.",
    },
  },
  {
    id: "mathematics",
    keywords: ["mathematics", "maths", "math", "arithmetic", "matemat"],
    text: {
      en: "Fermat’s Last Theorem sat in a margin note for 350 years. It was proved in 1995.",
      pt: "O Último Teorema de Fermat esteve numa nota de margem durante 350 anos. Foi demonstrado em 1995.",
    },
  },
];

/**
 * Short, well-sourced quotes on curiosity, doubt, guessing, or changing one's
 * mind. Uncertain or commonly misattributed lines were left out.
 */
export const SESSION_LOADING_QUOTES: readonly {
  text: string;
  attribution: string;
}[] = [
  {
    text: "I have no special talent. I am only passionately curious.",
    attribution: "Albert Einstein",
  },
  {
    text: "Doubt is not a pleasant condition, but certainty is absurd.",
    attribution: "Voltaire",
  },
  {
    text: "It is by logic that we prove, but by intuition that we discover.",
    attribution: "Henri Poincaré",
  },
  {
    text: "Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.",
    attribution: "Samuel Beckett",
  },
  {
    text: "I think it's much more interesting to live not knowing than to have answers which might be wrong.",
    attribution: "Richard Feynman",
  },
  {
    text: "If a man will begin with certainties, he shall end in doubts; but if he will be content to begin with doubts, he shall end in certainties.",
    attribution: "Francis Bacon",
  },
  {
    text: "One never notices what has been done; one can only see what remains to be done.",
    attribution: "Marie Curie",
  },
];

const PORTUGUESE_HINT =
  /\b(uma|umas|uns|nao|para|com|dos|das|pelo|pela|turma|alunos|alunas|calcule|sendo|probabilidade|matematica|enunciado)\b/;

export function foldLoadingText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function clampCuriosityHook(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.slice(0, MAX_HOOK_CHARS);
}

export function curiosityHookFromUnknown(value: unknown): string | null {
  const direct = clampCuriosityHook(value);
  if (direct) return direct;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  for (const key of HOOK_KEYS) {
    const found = clampCuriosityHook(record[key]);
    if (found) return found;
  }
  return null;
}

export function sessionLoadingLocale(
  locale: string | null | undefined,
  haystack: string,
): SessionLoadingLocale {
  const tag = String(locale ?? "")
    .trim()
    .toLowerCase();
  if (tag === "pt" || tag.startsWith("pt-")) return "pt";
  return PORTUGUESE_HINT.test(haystack) ? "pt" : "en";
}

export function collectLoadingHaystack(input: SessionLoadingLineInput): string {
  return foldLoadingText(
    [
      input.title,
      input.name,
      input.topic,
      input.description,
      input.haystack,
    ]
      .filter((part) => typeof part === "string" && part.trim())
      .join("\n"),
  );
}

function escapeKeywordPattern(keyword: string): string {
  return keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function haystackHasKeyword(haystack: string, keyword: string): boolean {
  const needle = foldLoadingText(keyword);
  if (!needle) return false;
  if (needle.includes(" ")) return haystack.includes(needle);
  return new RegExp(`(^|[^a-z0-9])${escapeKeywordPattern(needle)}([^a-z0-9]|$)`).test(
    haystack,
  );
}

export function matchTopicHookId(haystack: string): TopicHookId | null {
  const folded = foldLoadingText(haystack);
  if (!folded) return null;
  for (const hook of SESSION_TOPIC_HOOKS) {
    if (hook.keywords.some((keyword) => haystackHasKeyword(folded, keyword))) {
      return hook.id;
    }
  }
  return null;
}

export function stableIndex(seed: string, count: number): number {
  if (count <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % count;
}

export function sessionLoadingLine(input: SessionLoadingLineInput = {}): SessionLoadingLine {
  const explicit =
    curiosityHookFromUnknown(input.hook) ?? curiosityHookFromUnknown(input.settings);
  if (explicit) {
    return { kind: "hook", text: explicit, attribution: null };
  }

  const haystack = collectLoadingHaystack(input);
  const locale = sessionLoadingLocale(input.locale, haystack);
  const topicId = matchTopicHookId(haystack);
  if (topicId) {
    const hook = SESSION_TOPIC_HOOKS.find((row) => row.id === topicId);
    if (hook) {
      return { kind: "hook", text: hook.text[locale], attribution: null };
    }
  }

  const seed = String(input.seed || haystack || "session").trim() || "session";
  const quote = SESSION_LOADING_QUOTES[stableIndex(seed, SESSION_LOADING_QUOTES.length)]!;
  return { kind: "quote", text: quote.text, attribution: quote.attribution };
}

export function formatSessionLoadingLine(line: SessionLoadingLine): string {
  if (line.kind === "quote" && line.attribution) {
    return `“${line.text}” — ${line.attribution}`;
  }
  return line.text;
}
