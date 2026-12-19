"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Gavel,
  History,
  Scale,
  Send,
  XCircle,
} from "lucide-react";
import type {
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
    challengeReason: string;
    additionalEvidenceText: string;
    additionalEvidenceDate: string | null;
  }) => Promise<void>;
  onUpdateInsightStatus: (id: string, status: InsightStatus) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const activeInsight =
    insights.find((i) => i.id === selectedInsightId) ?? insights[0] ?? null;

  const [challengeReason, setChallengeReason] = useState("");
  const [additionalText, setAdditionalText] = useState("");
  const [additionalDate, setAdditionalDate] = useState("");

  if (insights.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-50">
          AI Courtroom
        </h1>
        <EmptyState
          icon={<Gavel className="h-6 w-6" aria-hidden="true" />}
          title="No insights to cross-examine yet"
          description="Run Gemini Analysis in Overview first to generate evidence-backed insights you can challenge, verify, revise, or reject."
        />
      </div>
    );
  }

  const evidenceById = new Map(evidence.map((e) => [e.id, e]));
  const historyForActive = activeInsight
    ? courtroomRecords.filter((r) => r.insightId === activeInsight.id)
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInsight || challengeReason.trim().length < 5) return;
    await onSubmitChallenge({
      insight: activeInsight,
      challengeReason: challengeReason.trim(),
      additionalEvidenceText: additionalText.trim(),
      additionalEvidenceDate: additionalDate || null,
    });
    setChallengeReason("");
    setAdditionalText("");
    setAdditionalDate("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50">
          AI Courtroom
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Challenge any insight with a reason or new evidence. ANVAY runs a separate skeptical Gemini verification pass and logs every verdict and revision.
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Courtroom Error" message={error} />}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Insight Selector List */}
        <aside className="space-y-2.5 lg:col-span-4" aria-label="Insights list">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Select Insight ({insights.length})
          </p>
          <div className="space-y-2">
            {insights.map((ins) => {
              const selected = activeInsight?.id === ins.id;
              const verdictCount = courtroomRecords.filter(
                (r) => r.insightId === ins.id
              ).length;
              return (
                <button
                  key={ins.id}
                  type="button"
                  onClick={() => onSelectInsight(ins.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                    selected
                      ? "border-violet-500/60 bg-violet-500/12"
                      : "border-[#1f2b48] bg-[#11192e] hover:border-[#2d3d64]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={ins.status} />
                    <ConfidenceBadge confidence={ins.confidence} />
                    {verdictCount > 0 && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                        {verdictCount} review(s)
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-100 leading-snug">
                    {ins.title}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Insight Dossier + Challenge Form */}
        <section className="space-y-5 lg:col-span-8">
          {activeInsight && (
            <>
              <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-400">
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      Claim Under Examination
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-50">
                      {activeInsight.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInsightStatus(activeInsight.id, "accepted")
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInsightStatus(activeInsight.id, "rejected")
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">
                  {activeInsight.conclusion}
                </p>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                      Supporting Evidence ({activeInsight.supportingEvidenceIds.length})
                    </p>
                    <div className="space-y-2">
                      {activeInsight.supportingEvidenceIds.map((id) => {
                        const rec = evidenceById.get(id);
                        return (
                          <div key={id} className="text-xs text-slate-300 space-y-1">
                            <CitationChip
                              id={id}
                              tone="support"
                              onClick={onInspectEvidence}
                            />
                            {rec && (
                              <p className="text-slate-400 line-clamp-2">
                                {rec.date ? `[${rec.date}] ` : ""}
                                {rec.excerpt}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                      Contradictory Evidence ({activeInsight.contradictoryEvidenceIds.length})
                    </p>
                    {activeInsight.contradictoryEvidenceIds.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No contradictory records currently attached. Submit a challenge below if you know of conflicting context.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {activeInsight.contradictoryEvidenceIds.map((id) => {
                          const rec = evidenceById.get(id);
                          return (
                            <div key={id} className="text-xs text-slate-300 space-y-1">
                              <CitationChip
                                id={id}
                                tone="contra"
                                onClick={onInspectEvidence}
                              />
                              {rec && (
                                <p className="text-slate-400 line-clamp-2">
                                  {rec.date ? `[${rec.date}] ` : ""}
                                  {rec.excerpt}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Challenge Submission Form */}
              {isVerifying ? (
                <LoadingPanel label="Running independent Gemini verification pass in AI Courtroom…" />
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-[#2d3d64] bg-[#0e1527] p-5 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-slate-100">
                    Challenge This Insight
                  </h3>
                  <div>
                    <label
                      htmlFor="challenge-reason"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Why should this claim be re-examined? (required, min 5 chars)
                    </label>
                    <textarea
                      id="challenge-reason"
                      rows={3}
                      required
                      minLength={5}
                      value={challengeReason}
                      onChange={(e) => setChallengeReason(e.target.value)}
                      placeholder="e.g. April's late commits were part of a one-off vendor outage rather than a recurring habit, and I took two weeks offline in March."
                      className="mt-1.5 w-full rounded-xl border border-[#2d3d64] bg-[#11192e] p-3 text-sm text-slate-100 placeholder:text-slate-500"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-3">
                      <label
                        htmlFor="challenge-extra-evidence"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Optional additional evidence (saved as a private record in your vault)
                      </label>
                      <textarea
                        id="challenge-extra-evidence"
                        rows={2}
                        value={additionalText}
                        onChange={(e) => setAdditionalText(e.target.value)}
                        placeholder="Paste omitted context, a calendar note, or receipt excerpt…"
                        className="mt-1.5 w-full rounded-xl border border-[#2d3d64] bg-[#11192e] p-2.5 text-xs text-slate-100 placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="challenge-extra-date"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Optional date
                      </label>
                      <input
                        id="challenge-extra-date"
                        type="date"
                        value={additionalDate}
                        onChange={(e) => setAdditionalDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#2d3d64] bg-[#11192e] px-2.5 py-2 text-xs text-slate-200"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={challengeReason.trim().length < 5}
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Run Verification Pass
                    </button>
                  </div>
                </form>
              )}

              {/* Courtroom Verdicts & Revision History */}
              {(historyForActive.length > 0 ||
                (activeInsight.revisionHistory?.length ?? 0) > 0) && (
                <section className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <History className="h-4 w-4 text-violet-400" aria-hidden="true" />
                    Verdicts & Revision History ({historyForActive.length})
                  </h3>

                  <div className="space-y-3">
                    {historyForActive.map((rec) => (
                      <article
                        key={rec.id}
                        className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <VerdictBadge verdict={rec.verdict} />
                          <span className="font-mono text-[11px] text-slate-400">
                            {new Date(rec.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          <strong>Challenge:</strong> {rec.challengeReason}
                        </p>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {rec.rationale}
                        </p>
                        {rec.whatChanged.length > 0 && (
                          <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-xs text-violet-100">
                            <p className="font-semibold">What changed:</p>
                            <ul className="mt-1 list-disc space-y-1 pl-4">
                              {rec.whatChanged.map((c, idx) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {rec.supportingEvidenceIds.map((id) => (
                            <CitationChip
                              key={id}
                              id={id}
                              tone="support"
                              onClick={onInspectEvidence}
                            />
                          ))}
                          {rec.contradictoryEvidenceIds.map((id) => (
                            <CitationChip
                              key={id}
                              id={id}
                              tone="contra"
                              onClick={onInspectEvidence}
                            />
                          ))}
                        </div>
                      </article>
                    ))}

                    {activeInsight.revisionHistory &&
                      activeInsight.revisionHistory.length > 0 && (
                        <div className="rounded-2xl border border-[#1f2b48] bg-[#0c1324] p-4 space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Prior Claim Snapshots
                          </p>
                          {activeInsight.revisionHistory.map((rev, idx) => (
                            <div
                              key={`${rev.timestamp}-${idx}`}
                              className="border-t border-[#1f2b48] pt-2 text-xs text-slate-400 first:border-t-0 first:pt-0"
                            >
                              <p className="text-slate-300">
                                <span className="font-mono text-[11px] text-violet-300">
                                  {rev.changedFields.join(", ")}
                                </span>{" "}
                                · prior status: {rev.previousStatus} · prior confidence:{" "}
                                {rev.previousConfidence}
                              </p>
                              <p className="mt-0.5 line-through opacity-75">
                                {rev.previousConclusion}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                </section>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
