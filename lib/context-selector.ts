import type { Evidence } from "./types";

const MONTH_MAP: Record<string, string> = {
  jan: "-01-",
  january: "-01-",
  feb: "-02-",
  february: "-02-",
  mar: "-03-",
  march: "-03-",
  apr: "-04-",
  april: "-04-",
  may: "-05-",
  jun: "-06-",
  june: "-06-",
  jul: "-07-",
  july: "-07-",
  aug: "-08-",
  august: "-08-",
  sep: "-09-",
  sept: "-09-",
  september: "-09-",
  oct: "-10-",
  october: "-10-",
  nov: "-11-",
  november: "-11-",
  dec: "-12-",
  december: "-12-",
};

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "what",
  "when",
  "where",
  "which",
  "were",
  "have",
  "has",
  "did",
  "does",
  "about",
  "your",
  "into",
  "over",
  "most",
  "more",
  "than",
  "some",
  "year",
  "month",
  "months",
  "tell",
  "show",
]);

/**
 * Select the most relevant subset of evidence records for a given query or claim,
 * preventing unnecessary full-ledger transmission to Gemini while preserving always-included IDs.
 */
export function selectRelevantEvidence(params: {
  evidence: Evidence[];
  query: string;
  alwaysIncludeIds?: string[];
  maxRecords?: number;
}): {
  selected: Evidence[];
  omittedCount: number;
} {
  const maxRecords = Math.max(1, params.maxRecords ?? 40);
  if (params.evidence.length <= maxRecords) {
    return { selected: params.evidence, omittedCount: 0 };
  }

  const alwaysSet = new Set(params.alwaysIncludeIds ?? []);
  const rawTokens = params.query
    .toLowerCase()
    .replace(/[^a-z0-9\-\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  const monthNeedles = new Set<string>();
  for (const tok of rawTokens) {
    if (MONTH_MAP[tok]) monthNeedles.add(MONTH_MAP[tok]);
    if (/^\d{4}-\d{2}$/.test(tok)) monthNeedles.add(tok);
  }

  const scored = params.evidence.map((rec) => {
    let score = 0;
    if (alwaysSet.has(rec.id)) score += 1000;

    const hay =
      `${rec.id} ${rec.category} ${rec.source} ${rec.excerpt} ${rec.observation} ${rec.contextNote ?? ""}`.toLowerCase();

    for (const needle of monthNeedles) {
      if (rec.date && rec.date.includes(needle)) score += 10;
    }

    for (const tok of rawTokens) {
      if (rec.category.toLowerCase().includes(tok)) score += 5;
      if (rec.id.toLowerCase() === tok) score += 50;
      if (hay.includes(tok)) score += 2;
    }

    // Mild boost for verified records & numeric expense entries on ties
    if (rec.verified) score += 0.25;
    if (typeof rec.amount === "number") score += 0.1;

    return { rec, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, maxRecords).map((s) => s.rec);
  return {
    selected,
    omittedCount: Math.max(0, params.evidence.length - selected.length),
  };
}
