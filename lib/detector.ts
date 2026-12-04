export const MIN_WORDS = 50;
export const MAX_CHARS = 8000;

export type Signal = {
  key: string;
  label: string;
  detail: string;
  weight: number;
  points: number;
};

export type DetectionResult =
  | { ok: false; message: string; wordCount: number }
  | { ok: true; aiScore: number; signals: Signal[]; wordCount: number };

const CONNECTORS = [
  "în concluzie",
  "in concluzie",
  "de asemenea",
  "prin urmare",
  "pe de altă parte",
  "pe de alta parte",
  "este important",
  "în plus",
  "in plus",
  "cu toate acestea",
  "în acest context",
  "in acest context",
  "merită menționat",
  "merita mentionat",
  "așadar",
  "asadar",
  "totodată",
  "totodata",
  "în esență",
  "in esenta",
  "however",
  "moreover",
  "furthermore",
  "in conclusion",
  "additionally",
  "it's important to note",
  "it is important to note",
  "in addition",
  "on the other hand",
  "therefore",
  "consequently",
  "in summary",
  "notably",
];

const WEIGHTS = {
  burstiness: 30,
  lexical: 15,
  connectors: 25,
  starts: 15,
  punctuation: 15,
} as const;

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function tokenize(text: string) {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

function sentencesOf(text: string) {
  const parts = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

function countPhrase(text: string, phrase: string) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
  return [...text.matchAll(pattern)].length;
}

function coefficientOfVariation(values: number[]) {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean === 0) return 0;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

function meanTypeTokenRatio(tokens: string[]) {
  const window = 50;
  if (tokens.length <= window) {
    return new Set(tokens).size / tokens.length;
  }
  let sum = 0;
  let samples = 0;
  for (let index = 0; index + window <= tokens.length; index += 10) {
    sum += new Set(tokens.slice(index, index + window)).size / window;
    samples += 1;
  }
  return samples === 0 ? 0 : sum / samples;
}

function signal(
  key: Signal["key"],
  label: string,
  detail: string,
  weight: number,
  intensity: number,
): Signal {
  return {
    key,
    label,
    detail,
    weight,
    points: Math.round(clamp(intensity) * weight),
  };
}

export function scoreBand(score: number): {
  label: string;
  tone: "low" | "mid" | "high";
} {
  if (score <= 30) return { label: "Probabil uman", tone: "low" };
  if (score <= 60) return { label: "Incert", tone: "mid" };
  return { label: "Probabil generat de AI", tone: "high" };
}

export function isSignal(value: unknown): value is Signal {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.key === "string" &&
    typeof record.label === "string" &&
    typeof record.detail === "string" &&
    typeof record.weight === "number" &&
    typeof record.points === "number"
  );
}

export function detectAi(rawText: string): DetectionResult {
  const text = rawText.trim();
  const tokens = tokenize(text);
  const wordCount = tokens.length;

  if (wordCount < MIN_WORDS) {
    return {
      ok: false,
      wordCount,
      message: `Textul este prea scurt. Sunt necesare cel puțin ${MIN_WORDS} de cuvinte.`,
    };
  }

  const sentences = sentencesOf(text);
  const enoughSentences = sentences.length >= 3;
  const lengths = sentences.map((sentence) => tokenize(sentence).length);
  const variation = coefficientOfVariation(lengths);

  const burstiness = enoughSentences
    ? signal(
        "burstiness",
        "Variația propozițiilor",
        variation < 0.35
          ? `Coeficient de variație ${variation.toFixed(2)}. Propozițiile au lungimi apropiate, un tipar frecvent în textul generat.`
          : `Coeficient de variație ${variation.toFixed(2)}. Lungimea propozițiilor variază, mai aproape de scrierea umană.`,
        WEIGHTS.burstiness,
        clamp((0.7 - variation) / 0.5),
      )
    : signal(
        "burstiness",
        "Variația propozițiilor",
        "Prea puține propoziții ca să măsurăm variația.",
        WEIGHTS.burstiness,
        0,
      );

  const diversity = meanTypeTokenRatio(tokens);
  const lexicalNearUniform = diversity >= 0.45 && diversity <= 0.72;
  const lexical = signal(
    "lexical",
    "Diversitate lexicală",
    lexicalNearUniform
      ? `Raportul mediu de cuvinte unice este ${diversity.toFixed(2)}, în zona uniformă din jurul lui 0,58.`
      : `Raportul mediu de cuvinte unice este ${diversity.toFixed(2)}, în afara zonei uniforme din jurul lui 0,58.`,
    WEIGHTS.lexical,
    clamp(1 - Math.abs(diversity - 0.58) / 0.28),
  );

  const connectorHits = CONNECTORS.reduce(
    (sum, phrase) => sum + countPhrase(text, phrase),
    0,
  );
  const connectorDensity = connectorHits / sentences.length;
  const connectors = signal(
    "connectors",
    "Conectori formali",
    connectorHits === 0
      ? "Nu am găsit conectori formali de tipul „în concluzie”, „de asemenea” sau „furthermore”."
      : `${connectorHits} conectori formali în ${sentences.length} propoziții.`,
    WEIGHTS.connectors,
    clamp((connectorDensity - 0.05) / 0.45),
  );

  const starts = sentences.map((sentence) => tokenize(sentence)[0] ?? "");
  const startCounts = new Map<string, number>();
  for (const start of starts) {
    if (!start) continue;
    startCounts.set(start, (startCounts.get(start) ?? 0) + 1);
  }
  const repeatedStart = Math.max(0, ...startCounts.values());
  const startShare = sentences.length === 0 ? 0 : repeatedStart / sentences.length;
  const sentenceStarts =
    sentences.length >= 4
      ? signal(
          "starts",
          "Începuturi de propoziție",
          `Cel mai repetat prim cuvânt acoperă ${Math.round(startShare * 100)}% din propoziții.`,
          WEIGHTS.starts,
          clamp((startShare - 0.2) / 0.4),
        )
      : signal(
          "starts",
          "Începuturi de propoziție",
          "Prea puține propoziții ca să judecăm începuturile.",
          WEIGHTS.starts,
          0,
        );

  const marks = text.match(/[?!;:()«»"'“”„—–…]/g)?.length ?? 0;
  const markRate = marks / sentences.length;
  const punctuation = enoughSentences
    ? signal(
        "punctuation",
        "Punctuație expresivă",
        markRate < 0.15
          ? "Aproape doar puncte. Lipsesc întrebările, parantezele și liniile de pauză."
          : `${marks} semne expresive (întrebări, paranteze, linii de pauză) în ${sentences.length} propoziții.`,
        WEIGHTS.punctuation,
        clamp((0.25 - markRate) / 0.25),
      )
    : signal(
        "punctuation",
        "Punctuație expresivă",
        "Prea puține propoziții ca să judecăm punctuația.",
        WEIGHTS.punctuation,
        0,
      );

  const signals = [burstiness, lexical, connectors, sentenceStarts, punctuation];
  const aiScore = clamp(
    signals.reduce((sum, item) => sum + item.points, 0),
    0,
    100,
  );

  return {
    ok: true,
    aiScore: Math.round(aiScore),
    signals,
    wordCount,
  };
}
