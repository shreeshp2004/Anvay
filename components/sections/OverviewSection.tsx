"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CalendarOff,
  CheckCircle2,
  Database,
  FilePlus2,
  Gavel,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import type {
  AnalysisSummary,
  DatasetStats,
  Evidence,
  Insight,
  InsightStatus,
  IntentionComparison,
  MissingChapterQuestion,
  NavSection,
} from "@/lib/types";
import {
  AlertBanner,
  AlignmentBadge,
  CitationChip,
  ConfidenceBadge,
  EmptyState,
  LoadingPanel,
  StatusBadge,
} from "@/components/ui/Badges";

interface GeminiStatus {
  configured: boolean;
  model: string;
  modelAvailable?: boolean;
  availableModels?: string[];
  message?: string;
  error?: string;
}

export function OverviewSection({
  evidence,
  stats,
  insights,
  intentions,
  missingQuestions,
  analysisSummary,
  geminiStatus,
  isVerifyingModel,
  isAnalyzing,
  demoLoaded,
  error,
  onVerifyModel,
  onLoadDemo,
  onRunAnalysis,
  onUpdateInsightStatus,
  onInspectEvidence,
  onAnswerMissingQuestion,
  onNavigate,
  onChallengeInsight,
  onClearAll,
}: {
  evidence: Evidence[];
  stats: DatasetStats;
  insights: Insight[];
  intentions: IntentionComparison[];
  missingQuestions: MissingChapterQuestion[];
  analysisSummary: AnalysisSummary | null;
  geminiStatus: GeminiStatus | null;
  isVerifyingModel: boolean;
  isAnalyzing: boolean;
  demoLoaded: boolean;
  error: string | null;
  onVerifyModel: () => void;
  onLoadDemo: () => void;
  onRunAnalysis: (focusNote?: string) => void;
  onUpdateInsightStatus: (id: string, status: InsightStatus) => void;
  onInspectEvidence: (id: string) => void;
  onAnswerMissingQuestion: (question: MissingChapterQuestion, answer: string, date: string | null) => void;
  onNavigate: (section: NavSection) => void;
  onChallengeInsight: (insightId: string) => void;
  onClearAll: () => void;
}) {
  const [focusNote, setFocusNote] = useState("");
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});

  const acceptedCount = insights.filter(
    (i) => i.status === "accepted" || i.status === "revised"
  ).length;
  const contradictionCount = insights.filter(
    (i) => i.kind === "contradiction" || i.contradictoryEvidenceIds.length > 0
  ).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#243252] bg-gradient-to-br from-[#11192e] via-[#0e1527] to-[#171230] p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Evidence-Grounded Year-in-Review Intelligence
            </p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              ANVAY — Your Year, Reconsidered
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Every claim is linked to verified evidence IDs from your ledger, challenged in AI Courtroom, grounded in deterministic TypeScript counts, and filtered through a server-side Privacy Firewall before public sharing.
            </p>
            {demoLoaded && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Synthetic Demo Input Dataset Loaded (raw inputs only — no pre-generated AI answers)
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {evidence.length === 0 && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-medium text-amber-100 hover:bg-amber-500/25"
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                Load Demo Dataset
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("vault")}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2d3d64] bg-[#131d36] px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-[#1c2948]"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Ingest Evidence
            </button>
            <button
              type="button"
              onClick={() => onRunAnalysis(focusNote.trim() || undefined)}
              disabled={evidence.length === 0 || isAnalyzing}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              {isAnalyzing ? "Analyzing…" : insights.length > 0 ? "Re-run Analysis" : "Run Gemini Analysis"}
            </button>
          </div>
        </div>
      </section>

      {/* Gemini API Live Status */}
      {geminiStatus && !geminiStatus.configured && (
        <AlertBanner
          variant="warning"
          title="GEMINI_API_KEY not configured"
          message="Add GEMINI_API_KEY to .env.local and restart the server to run real Gemini analysis, ingestion normalization, courtroom verification, Ask ANVAY, planning, and story generation. Local structured CSV/JSON/ICS/TXT parsing and demo dataset loading still work immediately."
        />
      )}
      {geminiStatus && geminiStatus.configured && (
        <AlertBanner
          variant={geminiStatus.modelAvailable === false ? "warning" : "info"}
          title={`Server Gemini Key Active · ${geminiStatus.model}`}
          message={
            geminiStatus.error ??
            geminiStatus.message ??
            "Credentials remain strictly server-side."
          }
          action={
            <button
              type="button"
              onClick={onVerifyModel}
              disabled={isVerifyingModel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-100 hover:bg-sky-500/25 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isVerifyingModel ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Verify Model
            </button>
          }
        />
      )}

      {error && <AlertBanner variant="error" title="Analysis Error" message={error} />}

      {/* Deterministic KPI Grid */}
      <section aria-label="Workspace key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4">
          <p className="text-xs font-medium text-slate-400">Evidence Records</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {stats.totalRecords}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {stats.datedRecords} dated · {stats.undatedRecords} undated
          </p>
        </div>
        <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4">
          <p className="text-xs font-medium text-slate-400">Year Coverage</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-violet-300">
            {stats.coveragePercent}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {stats.missingMonths.length > 0
              ? `Missing: ${stats.missingMonths.join(", ")}`
              : stats.year
                ? `All 12 months present (${stats.year})`
                : "Add dated evidence"}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4">
          <p className="text-xs font-medium text-slate-400">Privacy Split</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-300">
            {stats.publicCount} <span className="text-sm font-normal text-slate-400">public</span>{" "}
            <span className="text-slate-600">/</span>{" "}
            <span className="text-rose-300">{stats.privateCount}</span>{" "}
            <span className="text-sm font-normal text-slate-400">private</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Private records are blocked from Story Studio
          </p>
        </div>
        <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4">
          <p className="text-xs font-medium text-slate-400">Insights Validated</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {acceptedCount}{" "}
            <span className="text-sm font-normal text-slate-400">of {insights.length}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {contradictionCount} with contradictory evidence
          </p>
        </div>
      </section>

      {/* Optional focus prompt before analysis */}
      {evidence.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-[#1f2b48] bg-[#0e1527] p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="analysis-focus"
              className="block text-xs font-medium text-slate-300"
            >
              Optional analysis focus (sent with evidence when running Gemini Analysis)
            </label>
            <input
              id="analysis-focus"
              type="text"
              value={focusNote}
              onChange={(e) => setFocusNote(e.target.value)}
              placeholder="e.g. Check whether my spending and evening boundary goals matched my actual calendar and receipts"
              className="mt-1.5 w-full rounded-xl border border-[#2d3d64] bg-[#11192e] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          {evidence.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All Data
            </button>
          )}
        </section>
      )}

      {/* Analysis Loading / Empty / Results */}
      {isAnalyzing && (
        <LoadingPanel label="Running Annual Intelligence Engine — extracting patterns, contradictions, intentions, and missing chapters…" />
      )}

      {!isAnalyzing && evidence.length === 0 && (
        <EmptyState
          icon={<Database className="h-6 w-6" aria-hidden="true" />}
          title="Your Evidence Ledger is empty"
          description="Upload CSV, JSON, TXT, ICS, PDF, images, or audio in Evidence Vault — or load the clearly labelled 12-month synthetic demo input dataset to test real Gemini analysis right away."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onLoadDemo}
                className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Load Synthetic Demo Dataset
              </button>
              <button
                type="button"
                onClick={() => onNavigate("vault")}
                className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#1a2542]"
              >
                Open Evidence Vault
              </button>
            </div>
          }
        />
      )}

      {!isAnalyzing && evidence.length > 0 && insights.length === 0 && (
        <EmptyState
          icon={<BrainCircuit className="h-6 w-6" aria-hidden="true" />}
          title="Evidence ready for analysis"
          description={`You have ${stats.totalRecords} evidence record(s) across ${12 - stats.missingMonths.length} month(s). Run Gemini Analysis to generate citation-validated insights, Intention vs Reality comparisons, and Missing Chapters reflection prompts.`}
          action={
            <button
              type="button"
              onClick={() => onRunAnalysis(focusNote.trim() || undefined)}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Run Gemini Analysis
            </button>
          }
        />
      )}

      {/* Analysis Metadata Bar */}
      {analysisSummary && !isAnalyzing && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[#1f2b48] bg-[#0e1527] px-4 py-2.5 text-xs text-slate-400">
          <span>
            Last analyzed:{" "}
            <strong className="text-slate-200">
              {new Date(analysisSummary.analyzedAt).toLocaleString()}
            </strong>
          </span>
          <span>
            Model: <code className="font-mono text-violet-300">{analysisSummary.model}</code>
          </span>
          <span>
            Evidence checked:{" "}
            <strong className="text-slate-200">{analysisSummary.evidenceCount}</strong>
          </span>
          <span>
            Fabricated citations rejected:{" "}
            <strong
              className={
                analysisSummary.rejectedCitationsCount > 0
                  ? "text-amber-300"
                  : "text-emerald-300"
              }
            >
              {analysisSummary.rejectedCitationsCount}
            </strong>
          </span>
        </div>
      )}

      {/* Insights Grid */}
      {!isAnalyzing && insights.length > 0 && (
        <section aria-labelledby="insights-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="insights-heading" className="text-lg font-semibold text-slate-100">
              Annual Intelligence Insights ({insights.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("future")}
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
            >
              Build plans from accepted insights ({acceptedCount})
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {insights.map((insight) => (
              <article
                key={insight.id}
                className="flex flex-col justify-between rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 transition-colors hover:border-[#2d3d64]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {insight.kind && (
                      <span className="rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-violet-300">
                        {insight.kind.replace("_", " ")}
                      </span>
                    )}
                    <ConfidenceBadge confidence={insight.confidence} />
                    <StatusBadge status={insight.status} />
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-100">
                      {insight.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                      {insight.conclusion}
                    </p>
                  </div>

                  {insight.explanation && (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {insight.explanation}
                    </p>
                  )}

                  {insight.epistemicNote && (
                    <p className="rounded-lg border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                      <strong>Epistemic check:</strong> {insight.epistemicNote}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                      Supporting Evidence
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {insight.supportingEvidenceIds.map((id) => (
                        <CitationChip
                          key={id}
                          id={id}
                          tone="support"
                          onClick={onInspectEvidence}
                        />
                      ))}
                    </div>
                  </div>

                  {insight.contradictoryEvidenceIds.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                        Contradictory Evidence
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {insight.contradictoryEvidenceIds.map((id) => (
                          <CitationChip
                            key={id}
                            id={id}
                            tone="contra"
                            onClick={onInspectEvidence}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <details className="rounded-xl border border-[#1f2b48] bg-[#0c1324] px-3.5 py-2.5 text-xs">
                    <summary className="cursor-pointer font-medium text-slate-300 hover:text-slate-100">
                      Alternative explanations ({insight.alternativeExplanations.length}) & limitations ({insight.limitations.length})
                    </summary>
                    <div className="mt-2.5 space-y-2 text-slate-400">
                      <div>
                        <p className="font-semibold text-slate-300">Alternative explanations</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4">
                          {insight.alternativeExplanations.map((alt, i) => (
                            <li key={i}>{alt}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-300">Limitations</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4">
                          {insight.limitations.map((lim, i) => (
                            <li key={i}>{lim}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>

                  {insight.rejectedCitationIds && insight.rejectedCitationIds.length > 0 && (
                    <p className="text-xs text-amber-300">
                      Citation guard stripped unrecognized IDs:{" "}
                      {insight.rejectedCitationIds.join(", ")}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1f2b48] pt-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateInsightStatus(insight.id, "accepted")}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        insight.status === "accepted"
                          ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                          : "border-[#2d3d64] bg-[#0e1527] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-200"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateInsightStatus(insight.id, "rejected")}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        insight.status === "rejected"
                          ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                          : "border-[#2d3d64] bg-[#0e1527] text-slate-300 hover:border-rose-500/40 hover:text-rose-200"
                      }`}
                    >
                      Reject
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChallengeInsight(insight.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
                  >
                    <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                    Challenge in Courtroom
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Intention vs Reality */}
      {!isAnalyzing && intentions.length > 0 && (
        <section aria-labelledby="intentions-heading" className="space-y-4">
          <h2
            id="intentions-heading"
            className="flex items-center gap-2 text-lg font-semibold text-slate-100"
          >
            <Target className="h-5 w-5 text-violet-400" aria-hidden="true" />
            Intention vs Reality
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {intentions.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">{item.goal}</h3>
                  <AlignmentBadge alignment={item.alignment} />
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{item.assessment}</p>
                {item.sourceEvidenceIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                    <span>Goal source:</span>
                    {item.sourceEvidenceIds.map((id) => (
                      <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                    ))}
                  </div>
                )}
                {item.outcomeEvidenceIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                    <span>Outcome:</span>
                    {item.outcomeEvidenceIds.map((id) => (
                      <CitationChip
                        key={id}
                        id={id}
                        tone="support"
                        onClick={onInspectEvidence}
                      />
                    ))}
                  </div>
                )}
                {item.contradictoryEvidenceIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                    <span>Conflicting:</span>
                    {item.contradictoryEvidenceIds.map((id) => (
                      <CitationChip
                        key={id}
                        id={id}
                        tone="contra"
                        onClick={onInspectEvidence}
                      />
                    ))}
                  </div>
                )}
                {item.unknownFactors.length > 0 && (
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                    <strong>Unknown outcomes:</strong> {item.unknownFactors.join(" · ")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Missing Chapters */}
      {!isAnalyzing && (missingQuestions.length > 0 || stats.missingMonths.length > 0) && (
        <section aria-labelledby="missing-heading" className="space-y-4">
          <h2
            id="missing-heading"
            className="flex items-center gap-2 text-lg font-semibold text-slate-100"
          >
            <CalendarOff className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Missing Chapters & Reflection Prompts
          </h2>

          {(stats.missingMonths.length > 0 || stats.lowEvidenceCategories.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {stats.missingMonths.map((month) => (
                <span
                  key={month}
                  className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-200"
                >
                  Missing month: {month}
                </span>
              ))}
              {stats.lowEvidenceCategories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-slate-600/50 bg-slate-800/70 px-3 py-1 text-xs text-slate-300"
                >
                  Low-evidence category: {cat}
                </span>
              ))}
            </div>
          )}

          {missingQuestions.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {missingQuestions.map((q) => {
                const draft = draftAnswers[q.id] ?? "";
                const draftDate = draftDates[q.id] ?? "";
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                        {q.monthOrCategory}
                      </span>
                      <span className="text-xs text-slate-400">{q.focusArea}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-100">{q.question}</p>
                    <p className="text-xs text-slate-400">{q.rationale}</p>

                    {q.answeredEvidenceId ? (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Added to Evidence Vault as:</span>
                        <CitationChip
                          id={q.answeredEvidenceId}
                          tone="support"
                          onClick={onInspectEvidence}
                        />
                      </div>
                    ) : (
                      <form
                        className="space-y-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!draft.trim()) return;
                          onAnswerMissingQuestion(q, draft.trim(), draftDate || null);
                          setDraftAnswers((prev) => ({ ...prev, [q.id]: "" }));
                        }}
                      >
                        <textarea
                          rows={2}
                          value={draft}
                          onChange={(e) =>
                            setDraftAnswers((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="Add your reflection to save it as a new private evidence record…"
                          className="w-full rounded-xl border border-[#2d3d64] bg-[#0c1324] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="date"
                            value={draftDate}
                            onChange={(e) =>
                              setDraftDates((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            aria-label="Optional date for reflection evidence"
                            className="rounded-lg border border-[#2d3d64] bg-[#0c1324] px-2.5 py-1 text-xs text-slate-200"
                          />
                          <button
                            type="submit"
                            disabled={!draft.trim()}
                            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500 disabled:opacity-40"
                          >
                            Save as Evidence
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
