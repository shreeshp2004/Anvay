import Papa from "papaparse";
import { generateEvidenceId, normalizeDate } from "./evidence-utils";
import type { Evidence, EvidenceSourceType } from "./types";

export const MAX_TEXT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_MEDIA_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_FILES_PER_UPLOAD = 10;
export const MAX_CSV_ROWS = 250;

export const ALLOWED_EXTENSIONS = new Set([
  ".csv",
  ".json",
  ".txt",
  ".md",
  ".ics",
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".mp3",
  ".wav",
  ".m4a",
  ".ogg",
]);

export function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : "";
}

export function validateUploadFile(file: {
  name: string;
  size: number;
  type: string;
}): { ok: boolean; error?: string; kind?: "structured" | "text" | "multimodal" } {
  const ext = getExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Unsupported file type "${ext || file.type || "unknown"}". Supported: CSV, JSON, TXT, MD, ICS, PDF, PNG/JPG/WEBP, MP3/WAV/M4A/OGG.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, error: `File "${file.name}" is empty.` };
  }

  const isMultimodal = [
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".mp3",
    ".wav",
    ".m4a",
    ".ogg",
  ].includes(ext);

  const maxBytes = isMultimodal ? MAX_MEDIA_FILE_BYTES : MAX_TEXT_FILE_BYTES;
  if (file.size > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `File "${file.name}" exceeds the ${limitMb} MB size limit.`,
    };
  }

  if (ext === ".csv" || ext === ".json" || ext === ".ics") {
    return { ok: true, kind: "structured" };
  }
  if (ext === ".txt" || ext === ".md") {
    return { ok: true, kind: "text" };
  }
  return { ok: true, kind: "multimodal" };
}

function pickField(
  row: Record<string, unknown>,
  candidates: string[]
): string | null {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const match = keys.find(
      (k) => k.trim().toLowerCase() === candidate.toLowerCase()
    );
    if (match && row[match] !== undefined && row[match] !== null) {
      const value = String(row[match]).trim();
      if (value) return value;
    }
  }
  return null;
}

function parseNumericAmount(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^0-9.\-]/g, "");
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function inferSourcePrivacy(row: Record<string, unknown>): boolean {
  const priv = pickField(row, ["isPrivate", "private", "privacy"]);
  if (priv !== null) {
    const lowered = priv.toLowerCase();
    if (lowered === "false" || lowered === "public" || lowered === "0") {
      return false;
    }
  }
  // Default strictly to private for public sharing safety
  return true;
}

export interface ParseResult {
  records: Evidence[];
  warnings: string[];
  error?: string;
}

/**
 * Deterministic CSV parser using Papa Parse.
 * Preserves verbatim excerpts, validates dates strictly, never invents missing dates.
 */
export function parseCsvToEvidence(
  csvText: string,
  sourceName: string,
  options?: { isSynthetic?: boolean }
): ParseResult {
  const trimmed = csvText.trim();
  if (!trimmed) {
    return { records: [], warnings: [], error: "CSV content is empty." };
  }

  const parsed = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    transformHeader: (header) => header.trim(),
  });

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const firstErr = parsed.errors[0];
    warnings.push(
      `CSV parser noted ${parsed.errors.length} issue(s); first at row ${firstErr.row ?? "?"}: ${firstErr.message}`
    );
  }

  if (!parsed.data || parsed.data.length === 0) {
    return {
      records: [],
      warnings,
      error: "No data rows found in CSV file.",
    };
  }

  const rows = parsed.data.slice(0, MAX_CSV_ROWS);
  if (parsed.data.length > MAX_CSV_ROWS) {
    warnings.push(
      `Truncated CSV at ${MAX_CSV_ROWS} rows (file contained ${parsed.data.length} rows).`
    );
  }

  const records: Evidence[] = [];
  rows.forEach((row, idx) => {
    const rawDate = pickField(row, [
      "date",
      "timestamp",
      "day",
      "dtstart",
      "created_at",
      "event_date",
    ]);
    const date = normalizeDate(rawDate);
    if (rawDate && !date) {
      warnings.push(`Row ${idx + 1}: Unrecognized date "${rawDate}" kept as null.`);
    }

    const category =
      pickField(row, ["category", "type", "group", "tag", "bucket"]) ??
      (pickField(row, ["amount", "cost", "spend", "price"])
        ? "Finance"
        : "General");

    const titleOrDesc =
      pickField(row, [
        "excerpt",
        "description",
        "entry",
        "note",
        "notes",
        "text",
        "summary",
        "title",
        "merchant",
        "item",
        "activity",
      ]) ??
      Object.entries(row)
        .filter(([, v]) => String(v ?? "").trim().length > 0)
        .map(([k, v]) => `${k}: ${String(v).trim()}`)
        .join(" | ");

    if (!titleOrDesc) return;

    const amountRaw = pickField(row, [
      "amount",
      "cost",
      "expense",
      "spend",
      "price",
      "total",
      "value",
    ]);
    const amount = parseNumericAmount(amountRaw);
    const currency = pickField(row, ["currency", "curr"]) ?? undefined;
    const observation =
      pickField(row, ["observation", "outcome"]) ??
      (amount !== undefined
        ? `${category} entry recorded: ${titleOrDesc} (${currency ? `${currency} ` : ""}${amount}).`
        : `${category} record from ${sourceName}: ${titleOrDesc.slice(0, 180)}.`);

    const excerpt = titleOrDesc.slice(0, 1500);

    records.push({
      id: generateEvidenceId(sourceName, date, excerpt, idx),
      source: sourceName,
      date,
      category,
      excerpt,
      observation,
      isPrivate: inferSourcePrivacy(row),
      verified: false,
      sourceType: "csv",
      ...(amount !== undefined ? { amount } : {}),
      ...(currency ? { currency } : {}),
      ...(options?.isSynthetic ? { isSynthetic: true } : {}),
      createdAt: new Date().toISOString(),
    });
  });

  if (records.length === 0) {
    return {
      records: [],
      warnings,
      error: "CSV contained no usable non-empty rows.",
    };
  }

  return { records, warnings };
}

/**
 * Deterministic JSON parser supporting array of objects or `{ records: [...] }` / `{ entries: [...] }`.
 */
export function parseJsonToEvidence(
  jsonText: string,
  sourceName: string,
  options?: { isSynthetic?: boolean }
): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch (err) {
    return {
      records: [],
      warnings: [],
      error: `Invalid JSON: ${err instanceof Error ? err.message : "parse error"}`,
    };
  }

  let items: unknown[] = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.records)) items = obj.records;
    else if (Array.isArray(obj.entries)) items = obj.entries;
    else if (Array.isArray(obj.events)) items = obj.events;
    else if (Array.isArray(obj.logs)) items = obj.logs;
    else items = [obj];
  } else {
    return {
      records: [],
      warnings: [],
      error: "JSON must be an object or array of objects.",
    };
  }

  const warnings: string[] = [];
  const records: Evidence[] = [];
  items.slice(0, MAX_CSV_ROWS).forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const row = item as Record<string, unknown>;
    const rawDate = pickField(row, [
      "date",
      "timestamp",
      "day",
      "createdAt",
      "created_at",
    ]);
    const date = normalizeDate(rawDate);
    if (rawDate && !date) {
      warnings.push(`Entry ${idx + 1}: Unrecognized date "${rawDate}" kept as null.`);
    }
    const category =
      pickField(row, ["category", "type", "project", "tag"]) ?? "Projects";
    const excerpt = (
      pickField(row, [
        "excerpt",
        "text",
        "entry",
        "description",
        "summary",
        "message",
        "note",
        "title",
      ]) ?? JSON.stringify(row)
    ).slice(0, 2000);
    const observation = (
      pickField(row, ["observation", "outcome", "status"]) ?? excerpt.slice(0, 240)
    ).slice(0, 1000);
    const amount = parseNumericAmount(
      pickField(row, ["amount", "cost", "value"])
    );
    const currency = pickField(row, ["currency"]) ?? undefined;

    records.push({
      id: generateEvidenceId(sourceName, date, excerpt, idx),
      source: sourceName,
      date,
      category,
      excerpt,
      observation,
      isPrivate: inferSourcePrivacy(row),
      verified: false,
      sourceType: "json",
      ...(amount !== undefined ? { amount } : {}),
      ...(currency ? { currency } : {}),
      ...(options?.isSynthetic ? { isSynthetic: true } : {}),
      createdAt: new Date().toISOString(),
    });
  });

  if (records.length === 0) {
    return {
      records: [],
      warnings,
      error: "JSON contained no usable record objects.",
    };
  }

  return { records, warnings };
}

/**
 * Deterministic RFC 5545 ICS calendar parser extracting VEVENT entries.
 */
export function parseIcsToEvidence(
  icsText: string,
  sourceName: string,
  options?: { isSynthetic?: boolean }
): ParseResult {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const eventBlocks = unfolded.split(/BEGIN:VEVENT/i).slice(1);
  if (eventBlocks.length === 0) {
    return {
      records: [],
      warnings: [],
      error: "No VEVENT records found in ICS calendar file.",
    };
  }

  const warnings: string[] = [];
  const records: Evidence[] = [];

  eventBlocks.slice(0, MAX_CSV_ROWS).forEach((block, idx) => {
    const endIdx = block.search(/END:VEVENT/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const lines = body.split(/\r?\n/);

    let dtStart: string | null = null;
    let summary = "";
    let description = "";
    let categories = "";

    for (const line of lines) {
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).split(";")[0].toUpperCase();
      const val = line
        .slice(colonIdx + 1)
        .replace(/\\n/g, " ")
        .replace(/\\,/g, ",")
        .replace(/\\;/g, ";")
        .trim();
      if (key === "DTSTART") dtStart = val;
      else if (key === "SUMMARY") summary = val;
      else if (key === "DESCRIPTION") description = val;
      else if (key === "CATEGORIES") categories = val;
    }

    const date = normalizeDate(dtStart);
    if (dtStart && !date) {
      warnings.push(`Event ${idx + 1}: Could not parse DTSTART "${dtStart}".`);
    }

    const excerpt = [summary, description].filter(Boolean).join(" — ").trim();
    if (!excerpt) return;

    const category = categories.split(",")[0]?.trim() || "Calendar";

    records.push({
      id: generateEvidenceId(sourceName, date, excerpt, idx),
      source: sourceName,
      date,
      category,
      excerpt: excerpt.slice(0, 1500),
      observation: `Calendar event logged: ${summary || excerpt.slice(0, 120)}.`,
      isPrivate: true,
      verified: false,
      sourceType: "ics",
      ...(options?.isSynthetic ? { isSynthetic: true } : {}),
      createdAt: new Date().toISOString(),
    });
  });

  if (records.length === 0) {
    return {
      records: [],
      warnings,
      error: "ICS file contained no readable VEVENT summaries.",
    };
  }

  return { records, warnings };
}

/**
 * Deterministic TXT / pasted journal parser.
 * Splits entries separated by blank lines or dated headings (e.g. `2026-01-14: ...`).
 * Preserves verbatim excerpts and keeps undated entries with `date: null`.
 */
export function parseTextToEvidence(
  rawText: string,
  sourceName: string,
  sourceType: EvidenceSourceType = "txt",
  options?: { isSynthetic?: boolean }
): ParseResult {
  const cleaned = rawText.trim();
  if (!cleaned) {
    return { records: [], warnings: [], error: "Text content is empty." };
  }

  const blocks = cleaned
    .split(/\n{2,}|(?=^\d{4}-\d{2}-\d{2}\b)/m)
    .map((b) => b.trim())
    .filter((b) => b.length >= 6);

  const records: Evidence[] = [];
  blocks.slice(0, MAX_CSV_ROWS).forEach((block, idx) => {
    const dateMatch = /^(\d{4}-\d{2}-\d{2})(?:\s*[:\-–—]|\s+)/.exec(block);
    const date = dateMatch ? normalizeDate(dateMatch[1]) : null;
    const excerpt = block.slice(0, 2000);
    const lower = block.toLowerCase();

    let category = "Journal";
    if (/\b(goal|plan|resolution|intend|commit)\b/.test(lower)) {
      category = "Goals";
    } else if (/\b(run|gym|sleep|health|doctor|therapy|walk|habit)\b/.test(lower)) {
      category = "Health";
    } else if (/\b(ship|launch|deploy|project|code|client|meeting|work)\b/.test(lower)) {
      category = "Work";
    } else if (/\b(learn|course|book|read|study|workshop)\b/.test(lower)) {
      category = "Learning";
    } else if (/\b(spend|budget|save|expense|salary|invest)\b/.test(lower)) {
      category = "Finance";
    }

    records.push({
      id: generateEvidenceId(sourceName, date, excerpt, idx),
      source: sourceName,
      date,
      category,
      excerpt,
      observation: `Documented entry from ${sourceName}${date ? ` dated ${date}` : " (undated)"}.`,
      isPrivate: true,
      verified: false,
      sourceType,
      ...(options?.isSynthetic ? { isSynthetic: true } : {}),
      createdAt: new Date().toISOString(),
    });
  });

  if (records.length === 0) {
    return {
      records: [],
      warnings: [],
      error: "No readable text entries found.",
    };
  }

  return { records, warnings: [] };
}
