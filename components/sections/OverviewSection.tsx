"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Compass,
  Gavel,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import type {
  AnalysisSummary,
  BlindSpotItem,
  DatasetStats,
  Evidence,
  Insight,
  InsightStatus,
  IntentionComparison,
  NavSection,
  StrategicPriority,
  TurningPoint,
} from "@/lib/types";
import {
  AlertBanner,
  AlignmentBadge,
  CitationChip,
  ConfidenceBadge,
  LoadingPanel,
  StatusBadge,
} from "@/components/ui/Badges";

interface GeminiStatus {
  configured: boolean;
  model: string;
  modelAvailable?: boolean;
  message?: string;
  error?: string;
}

export function OverviewSection({
  evidence,
  stats,
  insights,
  intentions,
  turningPoints,
  blindSpots,
  strategicPriorities,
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
  onNavigate,
  onChallengeInsight,
  onClearAll,
}: {
  evidence: Evidence[];
  stats: DatasetStats;
  insights: Insight[];
  intentions: IntentionComparison[];
  turningPoints: TurningPoint[];
  blindSpots: BlindSpotItem[];
  strategicPriorities: StrategicPriority[];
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
  onNavigate: (section: NavSection) => void;
  onChallengeInsight: (insightId: string) => void;
  onClearAll: () => void;
}) {
  const [focusNote, setFocusNote] = useState("");
  const yearLabel = stats.year ?? "Annual";

  // First-time editorial landing hero matching the reference UI/UX top-left frame
  if (evidence.length === 0) {
    return (
      <div className="animate-fade-up space-y-8 py-4">
        <section
          className="editorial-card overflow-hidden rounded-3xl p-8 sm:p-12"
          style={{
            background:
              "radial-gradient(circle at 82% 28%, rgba(217, 155, 78, 0.16), transparent 45%), linear-gradient(135deg, var(--bg-card) 0%, var(--bg-canvas-elevated) 100%)",
          }}
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <p
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: "var(--accent-emerald-soft)",
                  color: "var(--accent-emerald-text)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Evidence-Grounded AI Reflection
              </p>
              <h1
                className="font-editorial text-4xl font-semibold tracking-tight sm:text-6xl leading-[1.06]"
                style={{ color: "var(--text-primary)" }}
              >
                ANVAY
                <span
                  className="block italic font-normal mt-1"
                  style={{ color: "var(--accent-emerald)" }}
                >
                  Your Year, Reconsidered
                </span>
              </h1>
              <p
                className="max-w-xl text-base leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Turn your past year into verified evidence, challenge assumptions in AI Courtroom, surface blind spots, and design a calmer, more intentional next chapter powered by Google Gemini.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("vault")}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.01]"
                  style={{ backgroundColor: "var(--accent-emerald)" }}
                >
                  Start Your Review
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-medium transition-colors"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--bg-card)",
                    color: "var(--text-primary)",
                  }}
                >
                  Load Synthetic Demo Dataset
                </button>
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Synthetic demo contains 12 months of raw input records only — zero pre-generated AI answers.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div
                className="rounded-2xl border p-6 space-y-4"
                style={{
                  backgroundColor: "var(--bg-canvas-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <p
                  className="font-editorial text-lg italic"
                  style={{ color: "var(--accent-emerald-text)" }}
                >
                  &ldquo;Reflection becomes honest the moment every claim has to cite its evidence.&rdquo;
                </p>
                <ul className="space-y-2.5 text-sm" style={{ color: "var(--text-secondary)" }}>
                  {[
                    "Reflect — import journals, calendars, CSVs & logs",
                    "Revisit — explore Life Fingerprint & Turning Points",
                    "Reconsider — cross-examine claims in AI Courtroom",
                    "Plan — turn accepted insights into a Q1–Q4 roadmap",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: "var(--accent-emerald)" }}
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Five pillars strip */}
        <section
          aria-label="Core platform pillars"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          {[
            { icon: BrainCircuit, title: "Evidence-Driven Analysis", desc: "Every claim links to real ledger IDs." },
            { icon: Scale, title: "Challenge AI Conclusions", desc: "Re-evaluate insights in AI Courtroom." },
            { icon: Calendar, title: "Discover Turning Points", desc: "Trace correlations without speculation." },
            { icon: Compass, title: "Plan a Better Year", desc: "Roadmap grounded in accepted insights." },
            { icon: ShieldCheck, title: "Privacy First", desc: "Public, Private & Sensitive firewall." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="editorial-card rounded-2xl p-4 space-y-1.5">
              <Icon
                className="h-4 w-4"
                style={{ color: "var(--accent-emerald)" }}
                aria-hidden="true"
              />
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {title}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {desc}
              </p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            Overview
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            A comprehensive look at your {yearLabel}, grounded in your own evidence.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            {yearLabel}
          </span>
          <button
            type="button"
            onClick={() => onRunAnalysis(focusNote.trim() || undefined)}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: "var(--accent-emerald)" }}
          >
            <BrainCircuit className="h-4 w-4" aria-hidden="true" />
            {isAnalyzing
              ? "Analyzing…"
              : insights.length > 0
                ? "Re-run Analysis"
                : "Run Gemini Analysis"}
          </button>
        </div>
      </div>

      {/* Editorial "Your Year in One Line" Banner matching mockup */}
      <section
        className="relative overflow-hidden rounded-3xl p-7 sm:p-9 text-white"
        style={{
          background:
            "linear-gradient(125deg, #132820 0%, #1d4032 55%, #6e5232 100%)",
        }}
      >
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-200/90">
          Your Year in One Line
        </p>
        <p className="font-editorial mt-2 max-w-3xl text-2xl italic leading-snug sm:text-4xl text-[#f8f5ec]">
          {analysisSummary?.yearInOneLine
            ? analysisSummary.yearInOneLine
            : `${stats.totalRecords} records gathered across ${12 - stats.missingMonths.length} documented months — run Gemini Analysis to synthesize your year.`}
        </p>
        {demoLoaded && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-500/25 px-3 py-1 text-xs font-medium text-amber-100">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Synthetic Demo Input Dataset (raw evidence only — run Gemini Analysis for live insights)
          </p>
        )}
      </section>

      {/* Gemini API status strip */}
      {geminiStatus && !geminiStatus.configured && (
        <AlertBanner
          variant="warning"
          title="GEMINI_API_KEY not configured"
          message="Add a valid GEMINI_API_KEY to .env.local and restart the server to enable live Gemini analysis, courtroom reviews, planning, and story generation."
        />
      )}
      {geminiStatus && geminiStatus.configured && (
        <AlertBanner
          variant={geminiStatus.modelAvailable === false ? "warning" : "info"}
          title={`Gemini Server Ready · ${geminiStatus.model}`}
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
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-card)",
                color: "var(--text-primary)",
              }}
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

      {/* Guided 5-Step Reflection Journey */}
      <section
        aria-label="Reflection journey progress"
        className="editorial-card rounded-2xl p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {[
            { num: 1, label: "Import Evidence", done: stats.totalRecords > 0, nav: "vault" as NavSection },
            { num: 2, label: "Run Analysis", done: insights.length > 0, nav: "overview" as NavSection },
            { num: 3, label: "AI Courtroom", done: insights.some((i) => i.status === "revised" || i.status === "accepted"), nav: "courtroom" as NavSection },
            { num: 4, label: "Future Architect", done: strategicPriorities.length > 0, nav: "future" as NavSection },
            { num: 5, label: "Story Studio", done: false, nav: "story" as NavSection },
          ].map((step) => (
            <button
              key={step.num}
              type="button"
              onClick={() => onNavigate(step.nav)}
              className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-medium transition-opacity hover:opacity-80"
              style={
                step.done
                  ? {
                      backgroundColor: "var(--accent-emerald-soft)",
                      color: "var(--accent-emerald-text)",
                    }
                  : {
                      backgroundColor: "var(--bg-canvas-elevated)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              <span className="font-mono text-[10px] font-bold">
                {step.done ? "✓" : step.num}
              </span>
              {step.label}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Editorial KPI Cards matching mockup */}
      <section aria-label="Annual snapshot metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("vault")}
          className="editorial-card rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <p className="font-editorial text-4xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {stats.totalRecords}
          </p>
          <p className="mt-1 text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
            Evidence Records
          </p>
          <p className="mt-1.5 text-xs" style={{ color: "var(--accent-emerald-text)" }}>
            {stats.coveragePercent}% year coverage · {stats.sensitiveCount} sensitive →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("turning-points")}
          className="editorial-card rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <p className="font-editorial text-4xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {turningPoints.length}
          </p>
          <p className="mt-1 text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
            Major Turning Points
          </p>
          <p className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
            View timeline & Butterfly Effect →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("blind-spots")}
          className="editorial-card rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <p className="font-editorial text-4xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {blindSpots.length || stats.missingMonths.length}
          </p>
          <p className="mt-1 text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
            Key Blind Spots
          </p>
          <p className="mt-1.5 text-xs" style={{ color: "var(--accent-amber-text)" }}>
            {stats.missingMonths.length} missing month(s) · Review →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("future")}
          className="editorial-card rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <p className="font-editorial text-4xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {strategicPriorities.length || 0}
          </p>
          <p className="mt-1 text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
            Strategic Priorities
          </p>
          <p className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
            Plan next year →
          </p>
        </button>
      </section>

      {/* Optional analysis focus input */}
      <section className="editorial-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="analysis-focus"
            className="block text-xs font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            Optional analysis focus (guiding question sent to Gemini with your ledger)
          </label>
          <input
            id="analysis-focus"
            type="text"
            value={focusNote}
            onChange={(e) => setFocusNote(e.target.value)}
            placeholder="e.g. Examine how my evening boundaries and spending habits shifted before and after September"
            className="mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm"
            style={{
              backgroundColor: "var(--bg-canvas-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium hover:opacity-80"
          style={{
            backgroundColor: "var(--accent-rose-soft)",
            color: "var(--accent-rose-text)",
          }}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear All Data
        </button>
      </section>

      {isAnalyzing && (
        <LoadingPanel label="Analyzing your evidence ledger for insights, turning points, Butterfly Effect links, and blind spots…" />
      )}

      {/* Insights Grid */}
      {!isAnalyzing && insights.length > 0 && (
        <section aria-labelledby="insights-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="insights-heading"
              className="font-editorial text-2xl font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              Validated Insights ({insights.length})
            </h2>
            {analysisSummary && (
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                Model: <code className="font-mono">{analysisSummary.model}</code> · Rejected citations:{" "}
                <strong>{analysisSummary.rejectedCitationsCount}</strong>
              </span>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {insights.map((insight) => (
              <article
                key={insight.id}
                className="editorial-card flex flex-col justify-between rounded-2xl p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 font-mono text-[11px]"
                      style={{
                        backgroundColor: "var(--bg-muted)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      v{insight.version ?? "1.0"}
                    </span>
                    <ConfidenceBadge confidence={insight.confidence} />
                    <StatusBadge status={insight.status} />
                  </div>
                  <div>
                    <h3
                      className="font-editorial text-xl font-medium leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {insight.title}
                    </h3>
                    <p
                      className="mt-1.5 text-sm leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {insight.conclusion}
                    </p>
                  </div>
                  {insight.epistemicNote && (
                    <p
                      className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                      style={{
                        backgroundColor: "var(--accent-slate-soft)",
                        color: "var(--accent-slate)",
                      }}
                    >
                      <strong>Epistemic note:</strong> {insight.epistemicNote}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {insight.supportingEvidenceIds.map((id) => (
                      <CitationChip
                        key={id}
                        id={id}
                        tone="support"
                        onClick={onInspectEvidence}
                      />
                    ))}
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

                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateInsightStatus(insight.id, "accepted")}
                      className="rounded-lg px-3 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--accent-emerald-soft)",
                        color: "var(--accent-emerald-text)",
                      }}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateInsightStatus(insight.id, "rejected")}
                      className="rounded-lg px-3 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--accent-rose-soft)",
                        color: "var(--accent-rose-text)",
                      }}
                    >
                      Reject
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChallengeInsight(insight.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--accent-emerald)" }}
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
            className="font-editorial flex items-center gap-2 text-2xl font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            <Target className="h-5 w-5" style={{ color: "var(--accent-emerald)" }} />
            Intention vs Reality
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {intentions.map((item) => (
              <div key={item.id} className="editorial-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    {item.goal}
                  </h3>
                  <AlignmentBadge alignment={item.alignment} />
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {item.assessment}
                </p>
                {item.documentedActions && item.documentedActions.length > 0 && (
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    <p className="font-semibold">Documented actions</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {item.documentedActions.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {item.sourceEvidenceIds.map((id) => (
                    <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                  ))}
                  {item.outcomeEvidenceIds.map((id) => (
                    <CitationChip key={id} id={id} tone="support" onClick={onInspectEvidence} />
                  ))}
                  {item.contradictoryEvidenceIds.map((id) => (
                    <CitationChip key={id} id={id} tone="contra" onClick={onInspectEvidence} />
                  ))}
                </div>
                {item.suggestedNextSteps && item.suggestedNextSteps.length > 0 && (
                  <p
                    className="rounded-xl px-3 py-2 text-xs"
                    style={{
                      backgroundColor: "var(--accent-emerald-soft)",
                      color: "var(--accent-emerald-text)",
                    }}
                  >
                    <strong>Next step:</strong> {item.suggestedNextSteps[0]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
