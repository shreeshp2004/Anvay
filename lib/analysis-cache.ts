import { stableHash } from "./evidence-utils";
import type { Evidence } from "./types";

interface CacheEntry<T> {
  value: T;
  createdAt: number;
}

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 40;

/**
 * Bounded in-memory TTL cache keyed by deterministic evidence ledger hash.
 * Automatically invalidates whenever any record is added, edited, deleted, or privacy-changed.
 */
export class AnalysisCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly ttlMs: number = DEFAULT_TTL_MS,
    private readonly maxEntries: number = MAX_CACHE_ENTRIES
  ) {}

  get(key: string, now: number = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (now - entry.createdAt > this.ttlMs) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, now: number = Date.now()): void {
    if (this.store.has(key)) this.store.delete(key);
    this.store.set(key, { value, createdAt: now });
    while (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (!oldestKey) break;
      this.store.delete(oldestKey);
    }
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

export function buildAnalysisCacheKey(params: {
  evidence: Evidence[];
  model: string;
  scopeKey?: string;
  focusNote?: string;
}): string {
  const canonical = params.evidence
    .map(
      (e) =>
        `${e.id}|${e.date ?? ""}|${e.category}|${e.privacy ?? (e.isPrivate ? "private" : "public")}|${e.excerpt}|${e.observation}|${e.contextNote ?? ""}`
    )
    .sort()
    .join("\n");
  return `ANL-${stableHash(`${params.scopeKey ?? "local"}||${params.model}||${params.focusNote ?? ""}||${canonical}`)}`;
}

/** Shared server-side analysis cache instance */
export const sharedAnalysisCache = new AnalysisCache();
