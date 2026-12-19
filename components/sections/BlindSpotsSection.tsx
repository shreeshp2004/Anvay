"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarOff,
  CheckCircle2,
  EyeOff,
  Repeat,
} from "lucide-react";
import type { BlindSpotItem, DatasetStats } from "@/lib/types";
import { CitationChip, EmptyState } from "@/components/ui/Badges";

const KIND_STYLE: Record<
  BlindSpotItem["kind"],
  {
    bg: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }
> = {
  missing_data: {
    bg: "var(--accent-amber-soft)",
    accent: "var(--accent-amber-text)",
    icon: CalendarOff,
    label: "Missing Data",
  },
  underrepresented: {
    bg: "var(--accent-slate-soft)",
    accent: "var(--accent-slate)",
    icon: BarChart3,
    label: "Underrepresented",
  },
  inconsistency: {
    bg: "var(--accent-rose-soft)",
    accent: "var(--accent-rose-text)",
    icon: AlertTriangle,
    label: "Potential Inconsistency",
  },
  unresolved_goal: {
    bg: "var(--accent-emerald-soft)",
    accent: "var(--accent-emerald-text)",
    icon: Repeat,
    label: "Repeated Unresolved Goal",
  },
  insufficient_evidence: {
    bg: "var(--accent-lavender-soft)",
    accent: "var(--accent-lavender)",
    icon: EyeOff,
    label: "Insufficient Evidence",
  },
};

export function BlindSpotsSection({
  blindSpots,
  stats,
  onAnswerBlindSpot,
  onInspectEvidence,
}: {
  blindSpots: BlindSpotItem[];
  stats: DatasetStats;
  onAnswerBlindSpot: (item: BlindSpotItem, answer: string, date: string | null) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});

  // Always show deterministic missing-month/low-category items even before Gemini runs
  const deterministicItems: BlindSpotItem[] =
    blindSpots.length > 0
      ? blindSpots
      : [
          ...stats.missingMonths.map((m) => ({
            id: `DET-MISS-${m}`,
            kind: "missing_data" as const,
            title: `Missing Data: ${m}`,
            summary: `No evidence records were imported for ${m}.`,
            whyItMatters:
              "Without records from this month, trend comparisons and causal interpretations remain incomplete. Missing records never mean nothing happened.",
            question: `What stood out for you in ${m} that is currently missing from your vault?`,
            monthOrCategory: m,
            evidenceIds: [],
          })),
          ...stats.lowEvidenceCategories.map((cat) => ({
            id: `DET-LOW-${cat}`,
            kind: "underrepresented" as const,
            title: `Underrepresented: ${cat}`,
            summary: `Only ${stats.categoryCounts[cat]} record(s) documented in ${cat}.`,
            whyItMatters:
              "Drawing conclusions from 1–2 records risks overgeneralizing from isolated moments.",
            question: `Are there moments or outcomes in "${cat}" you want to add for a balanced review?`,
            monthOrCategory: cat,
            evidenceIds: [],
          })),
        ];

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <h1
          className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
          style={{ color: "var(--text-primary)" }}
        >
          Blind Spot Detector
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Areas with missing, limited, or inconsistent evidence. Missing records are never interpreted as proof that an activity did not happen.
        </p>
      </div>

      {deterministicItems.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" aria-hidden="true" />}
          title="No blind spots detected yet"
          description="Import evidence and run Gemini Analysis to check for missing months, underrepresented categories, contradictions, and unresolved goals."
        />
      ) : (
        <div className="space-y-3.5">
          {deterministicItems.map((item) => {
            const style = KIND_STYLE[item.kind];
            const Icon = style.icon;
            const open = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl border p-5 transition-all"
                style={{
                  backgroundColor: style.bg,
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 max-w-3xl">
                    <div
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 dark:bg-black/20"
                      style={{ color: style.accent }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p
                        className="text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: style.accent }}
                      >
                        {style.label} · {item.monthOrCategory}
                      </p>
                      <h2
                        className="mt-0.5 font-editorial text-xl font-medium"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {item.title}
                      </h2>
                      <p
                        className="mt-1 text-sm leading-relaxed"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {item.summary}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : item.id)}
                    className="rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-opacity hover:opacity-85 dark:bg-black/25"
                    style={{ color: style.accent }}
                  >
                    {open ? "Hide details" : "Why it matters →"}
                  </button>
                </div>

                {open && (
                  <div
                    className="mt-4 rounded-xl border p-4 space-y-3"
                    style={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      <strong style={{ color: "var(--text-primary)" }}>Why it matters:</strong>{" "}
                      {item.whyItMatters}
                    </p>
                    {item.evidenceIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.evidenceIds.map((id) => (
                          <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                        ))}
                      </div>
                    )}
                    {item.answeredEvidenceId ? (
                      <div className="flex items-center gap-2 text-xs" style={{ color: "var(--accent-emerald-text)" }}>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Saved as new Private evidence:</span>
                        <CitationChip
                          id={item.answeredEvidenceId}
                          tone="support"
                          onClick={onInspectEvidence}
                        />
                      </div>
                    ) : (
                      <form
                        className="space-y-2 pt-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const ans = (draftAnswers[item.id] ?? "").trim();
                          if (!ans) return;
                          onAnswerBlindSpot(item, ans, draftDates[item.id] || null);
                          setDraftAnswers((p) => ({ ...p, [item.id]: "" }));
                        }}
                      >
                        <label className="block text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                          {item.question}
                        </label>
                        <textarea
                          rows={2}
                          value={draftAnswers[item.id] ?? ""}
                          onChange={(e) =>
                            setDraftAnswers((p) => ({ ...p, [item.id]: e.target.value }))
                          }
                          placeholder="Add your reflection — saved as a Private record in your Evidence Vault…"
                          className="w-full rounded-xl border p-2.5 text-xs"
                          style={{
                            backgroundColor: "var(--bg-canvas-elevated)",
                            borderColor: "var(--border-subtle)",
                          }}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="date"
                            value={draftDates[item.id] ?? ""}
                            onChange={(e) =>
                              setDraftDates((p) => ({ ...p, [item.id]: e.target.value }))
                            }
                            aria-label="Optional date for reflection"
                            className="rounded-lg border px-2.5 py-1 text-xs"
                            style={{
                              backgroundColor: "var(--bg-canvas-elevated)",
                              borderColor: "var(--border-subtle)",
                            }}
                          />
                          <button
                            type="submit"
                            className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white"
                            style={{ backgroundColor: "var(--accent-emerald)" }}
                          >
                            Save as Evidence
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
