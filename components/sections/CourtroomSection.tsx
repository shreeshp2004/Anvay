"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Gavel,
  History,
  Send,
  XCircle,
} from "lucide-react";
import type {
  ChallengeMode,
  CourtroomRecord,
  Evidence,
  Insight,
  InsightStatus,
} from "@/lib/types";
import {
  AlertBanner,
  CitationChip,
  ConfidenceBadge,
  EmptyState,
  LoadingPanel,
  StatusBadge,
  VerdictBadge,
} from "@/components/ui/Badges";

const CHALLENGE_MODES: Array<{ id: ChallengeMode; label: string; placeholder: string }> = [
  {
    id: "disagree",
    label: "Disagree",
    placeholder: "Explain why you disagree with this conclusion…",
  },
  {
    id: "context",
    label: "Add Context",
    placeholder: "Share missing context that changes how these records should be read…",
  },
  {
    id: "counter_evidence",
    label: "Add Counter-Evidence",
    placeholder: "Summarize the counter-evidence and attach details below…",
  },
  {
    id: "alternative",
    label: "Request Alternative",
    placeholder: "Ask Gemini to propose a competing interpretation of the same evidence…",
  },
  {
    id: "reconsider",
    label: "Reconsider",
    placeholder: "Ask for a full independent re-evaluation of this claim…",
  },
];

export function CourtroomSection({
  insights,
  evidence,
  courtroomRecords,
  selectedInsightId,
  isVerifying,
  error,
  onSelectInsight,
  onSubmitChallenge,
  onUpdateInsightStatus,
  onInspectEvidence,
}: {
  insights: Insight[];
  evidence: Evidence[];
  courtroomRecords: CourtroomRecord[];
  selectedInsightId: string | null;
  isVerifying: boolean;
  error: string | null;
  onSelectInsight: (id: string) => void;
  onSubmitChallenge: (payload: {
    insight: Insight;
    challengeMode: ChallengeMode;
    challengeReason: string;
    additionalEvidenceText: string;
    additionalEvidenceDate: string | null;
  }) => Promise<void>;
  onUpdateInsightStatus: (id: string, status: InsightStatus) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const activeInsight =
    insights.find((i) => i.id === selectedInsightId) ?? insights[0] ?? null;

  const [mode, setMode] = useState<ChallengeMode>("disagree");
  const [challengeReason, setChallengeReason] = useState("");
  const [additionalText, setAdditionalText] = useState("");
  const [additionalDate, setAdditionalDate] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  if (insights.length === 0) {
    return (
      <div className="space-y-4">
        <h1
          className="font-editorial text-3xl font-semibold"
          style={{ color: "var(--text-primary)" }}
        >
          AI Courtroom
        </h1>
        <EmptyState
          icon={<Gavel className="h-6 w-6" aria-hidden="true" />}
          title="No claims in session yet"
          description="Run Gemini Analysis on Overview first so ANVAY generates evidence-backed claims you can cross-examine here."
        />
      </div>
    );
  }

  const evidenceById = new Map(evidence.map((e) => [e.id, e]));
  const historyForActive = activeInsight
    ? courtroomRecords.filter((r) => r.insightId === activeInsight.id)
    : [];
  const activeModeMeta =
    CHALLENGE_MODES.find((m) => m.id === mode) ?? CHALLENGE_MODES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInsight || challengeReason.trim().length < 5) return;
    await onSubmitChallenge({
      insight: activeInsight,
      challengeMode: mode,
      challengeReason: challengeReason.trim(),
      additionalEvidenceText: additionalText.trim(),
      additionalEvidenceDate: additionalDate || null,
    });
    setChallengeReason("");
    setAdditionalText("");
    setAdditionalDate("");
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="font-editorial flex items-center gap-2.5 text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            <Gavel className="h-7 w-7" style={{ color: "var(--accent-emerald)" }} />
            AI Courtroom
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Challenge, verify, and refine ANVAY&apos;s conclusions with real evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--bg-card)",
            color: "var(--text-primary)",
          }}
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Revision History ({historyForActive.length})
        </button>
      </div>

      {error && <AlertBanner variant="error" title="Courtroom Error" message={error} />}

      {/* Horizontal compact claim selector pills when multiple insights exist */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Select claim to review">
        {insights.map((ins) => {
          const selected = activeInsight?.id === ins.id;
          return (
            <button
              key={ins.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectInsight(ins.id)}
              className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
              style={
                selected
                  ? {
                      backgroundColor: "var(--accent-emerald)",
                      color: "#fff",
                      borderColor: "var(--accent-emerald)",
                    }
                  : {
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-secondary)",
                      borderColor: "var(--border-subtle)",
                    }
              }
            >
              {ins.title.length > 36 ? `${ins.title.slice(0, 35)}…` : ins.title}
            </button>
          );
        })}
      </div>

      {activeInsight && (
        <section className="editorial-card rounded-3xl p-6 sm:p-7 space-y-6">
          {/* Claim header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2.5 py-1 font-mono text-xs font-semibold"
                style={{
                  backgroundColor: "var(--accent-amber-soft)",
                  color: "var(--accent-amber-text)",
                }}
              >
                Claim v{activeInsight.version ?? "1.0"}
              </span>
              <StatusBadge status={activeInsight.status} />
            </div>
            <div className="flex items-center gap-2">
              <ConfidenceBadge confidence={activeInsight.confidence} />
              <button
                type="button"
                onClick={() => onUpdateInsightStatus(activeInsight.id, "accepted")}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: "var(--accent-emerald-soft)",
                  color: "var(--accent-emerald-text)",
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Accept
              </button>
              <button
                type="button"
                onClick={() => onUpdateInsightStatus(activeInsight.id, "rejected")}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: "var(--accent-rose-soft)",
                  color: "var(--accent-rose-text)",
                }}
              >
                <XCircle className="h-3.5 w-3.5" /> Reject
              </button>
            </div>
          </div>

          <div>
            <h2
              className="font-editorial text-2xl font-semibold leading-snug sm:text-3xl"
              style={{ color: "var(--text-primary)" }}
            >
              {activeInsight.title}
            </h2>
            <p
              className="mt-2 text-base leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {activeInsight.conclusion}
            </p>
          </div>

          {/* Supporting vs Contradictory side-by-side panels matching mockup */}
          <div className="grid gap-4 md:grid-cols-2">
            <div
              className="rounded-2xl border p-4 space-y-2.5"
              style={{
                backgroundColor: "var(--accent-emerald-soft)",
                borderColor: "color-mix(in srgb, var(--accent-emerald) 22%, transparent)",
              }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--accent-emerald-text)" }}
              >
                Supporting Evidence ({activeInsight.supportingEvidenceIds.length})
              </p>
              <ul className="space-y-2 text-xs">
                {activeInsight.supportingEvidenceIds.map((id) => {
                  const rec = evidenceById.get(id);
                  return (
                    <li key={id} className="space-y-1">
                      <CitationChip id={id} tone="support" onClick={onInspectEvidence} />
                      {rec && (
                        <p className="leading-relaxed" style={{ color: "var(--text-primary)" }}>
                          {rec.date ? `[${rec.date}] ` : ""}
                          {rec.excerpt}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div
              className="rounded-2xl border p-4 space-y-2.5"
              style={{
                backgroundColor: "var(--accent-rose-soft)",
                borderColor: "color-mix(in srgb, var(--accent-rose) 22%, transparent)",
              }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--accent-rose-text)" }}
              >
                Contradictory Evidence ({activeInsight.contradictoryEvidenceIds.length})
              </p>
              {activeInsight.contradictoryEvidenceIds.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  No contradictory records currently attached. Add counter-evidence below if you know of conflicting context.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {activeInsight.contradictoryEvidenceIds.map((id) => {
                    const rec = evidenceById.get(id);
                    return (
                      <li key={id} className="space-y-1">
                        <CitationChip id={id} tone="contra" onClick={onInspectEvidence} />
                        {rec && (
                          <p className="leading-relaxed" style={{ color: "var(--text-primary)" }}>
                            {rec.date ? `[${rec.date}] ` : ""}
                            {rec.excerpt}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Alternative Interpretations & Limitations */}
          <div className="grid gap-4 text-xs md:grid-cols-2">
            <div
              className="rounded-xl border p-3.5"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas-elevated)" }}
            >
              <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                Alternative Interpretations
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4" style={{ color: "var(--text-secondary)" }}>
                {activeInsight.alternativeExplanations.map((alt, idx) => (
                  <li key={idx}>{alt}</li>
                ))}
              </ul>
            </div>
            <div
              className="rounded-xl border p-3.5"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas-elevated)" }}
            >
              <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                Evidence Limitations
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4" style={{ color: "var(--text-secondary)" }}>
                {activeInsight.limitations.map((lim, idx) => (
                  <li key={idx}>{lim}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5 Challenge Mode Pills + Inline Input matching mockup */}
          {isVerifying ? (
            <LoadingPanel label="Re-evaluating claim with your challenge in AI Courtroom…" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 border-t pt-5" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex flex-wrap gap-2">
                {CHALLENGE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      mode === m.id
                        ? {
                            backgroundColor: "var(--accent-emerald)",
                            color: "#fff",
                            borderColor: "var(--accent-emerald)",
                          }
                        : {
                            backgroundColor: "var(--bg-canvas-elevated)",
                            color: "var(--text-primary)",
                            borderColor: "var(--border-subtle)",
                          }
                    }
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {(mode === "counter_evidence" || mode === "context") && (
                <div className="grid gap-2.5 sm:grid-cols-4">
                  <textarea
                    rows={2}
                    value={additionalText}
                    onChange={(e) => setAdditionalText(e.target.value)}
                    placeholder="Optional additional evidence or context (saved as Private record in Evidence Vault)…"
                    aria-label="Additional evidence text"
                    className="rounded-xl border p-2.5 text-xs sm:col-span-3"
                    style={{
                      backgroundColor: "var(--bg-canvas-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                  <input
                    type="date"
                    value={additionalDate}
                    onChange={(e) => setAdditionalDate(e.target.value)}
                    aria-label="Optional date"
                    className="rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: "var(--bg-canvas-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: "var(--text-muted)" }}>
                <span>Quick challenge prompts:</span>
                {[
                  "This reflects a one-off exception rather than a year-long pattern.",
                  "Another concurrent event may better explain this correlation.",
                  "Missing months weaken this claim — please lower confidence.",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setChallengeReason(prompt)}
                    className="rounded-full border px-2.5 py-0.5 transition-colors hover:opacity-80"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {prompt.length > 38 ? `${prompt.slice(0, 37)}…` : prompt}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  id="challenge-reason"
                  type="text"
                  required
                  minLength={5}
                  value={challengeReason}
                  onChange={(e) => setChallengeReason(e.target.value)}
                  placeholder={activeModeMeta.placeholder}
                  aria-label="Challenge reason"
                  className="flex-1 rounded-xl border px-4 py-3 text-sm"
                  style={{
                    backgroundColor: "var(--bg-canvas-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
                <button
                  type="submit"
                  disabled={challengeReason.trim().length < 5}
                  aria-label="Run Verification Pass"
                  className="inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-40"
                  style={{ backgroundColor: "var(--accent-emerald)" }}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Verify
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Side-by-side Original vs Revised comparison + Revision History */}
      {(historyForActive.length > 0 || showHistory) && (
        <section className="space-y-4">
          <h3
            className="font-editorial text-2xl font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            Verdicts & Side-by-Side Revisions ({historyForActive.length})
          </h3>
          {historyForActive.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              No challenges submitted for this claim yet.
            </p>
          ) : (
            historyForActive.map((rec) => (
              <article key={rec.id} className="editorial-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <VerdictBadge verdict={rec.verdict} />
                    {rec.challengeMode && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize"
                        style={{ backgroundColor: "var(--bg-muted)", color: "var(--text-secondary)" }}
                      >
                        Mode: {rec.challengeMode.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {new Date(rec.timestamp).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  <strong>Your challenge:</strong> {rec.challengeReason}
                </p>

                {/* Original vs Revised side-by-side */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div
                    className="rounded-xl border p-3.5 text-xs space-y-1"
                    style={{
                      backgroundColor: "var(--bg-canvas-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <p className="font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                      Original Conclusion
                    </p>
                    <p className="font-medium line-through opacity-75" style={{ color: "var(--text-primary)" }}>
                      {rec.originalConclusion ?? "Prior claim snapshot"}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-3.5 text-xs space-y-1"
                    style={{
                      backgroundColor: "var(--accent-emerald-soft)",
                      borderColor: "color-mix(in srgb, var(--accent-emerald) 25%, transparent)",
                    }}
                  >
                    <p className="font-semibold uppercase tracking-wider" style={{ color: "var(--accent-emerald-text)" }}>
                      Revised Verdict
                    </p>
                    <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                      {rec.revisedConclusion ?? rec.rationale}
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  <strong>Why:</strong> {rec.rationale}
                </p>

                {rec.whatChanged.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {rec.whatChanged.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
}
