"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  CheckSquare,
  Compass,
  GitBranch,
  Plus,
  Sparkles,
  Square,
  Trash2,
  XCircle,
} from "lucide-react";
import { generatePlanIcs } from "@/lib/evidence-utils";
import type {
  ActionPlanItem,
  AlternateScenario,
  Evidence,
  Insight,
  PriorityStatus,
  QuarterMilestone,
  StrategicPriority,
} from "@/lib/types";
import {
  AlertBanner,
  CitationChip,
  EmptyState,
  LoadingPanel,
} from "@/components/ui/Badges";

const PRIORITY_STYLES = [
  { bg: "var(--accent-emerald-soft)", accent: "var(--accent-emerald-text)" },
  { bg: "var(--accent-amber-soft)", accent: "var(--accent-amber-text)" },
  { bg: "var(--accent-lavender-soft)", accent: "var(--accent-lavender)" },
];

const HABIT_SUGGESTIONS = [
  "Strict 6:30pm workday shutdown rule",
  "Dining & delivery cap below $250/month",
  "One scoped project release at a time",
  "Meeting-free Friday deep-focus morning",
];

type TabKey = "roadmap" | "milestones" | "habits" | "metrics" | "risks";

export function FutureSection({
  evidence,
  insights,
  priorities,
  quarters,
  plans,
  scenarios,
  isPlanning,
  isSimulating,
  planError,
  scenarioError,
  onGeneratePlans,
  onUpdatePriorityStatus,
  onToggleAction,
  onAddAction,
  onDeleteAction,
  onDeletePlan,
  onUpdatePlanGoal,
  onExploreAlternateFutures,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  insights: Insight[];
  priorities: StrategicPriority[];
  quarters: QuarterMilestone[];
  plans: ActionPlanItem[];
  scenarios: AlternateScenario[];
  isPlanning: boolean;
  isSimulating: boolean;
  planError: string | null;
  scenarioError: string | null;
  onGeneratePlans: (constraints?: string) => Promise<void>;
  onUpdatePriorityStatus: (id: string, status: PriorityStatus) => void;
  onToggleAction: (planId: string, actionId: string) => void;
  onAddAction: (planId: string, title: string, weekLabel: string, cadence: string) => void;
  onDeleteAction: (planId: string, actionId: string) => void;
  onDeletePlan: (planId: string) => void;
  onUpdatePlanGoal: (planId: string, newGoal: string) => void;
  onExploreAlternateFutures: (selectedHabits: string[], constraints?: string) => Promise<void>;
  onInspectEvidence: (id: string) => void;
}) {
  const [constraints, setConstraints] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("roadmap");
  const [newActionDrafts, setNewActionDrafts] = useState<Record<string, string>>({});
  const [selectedHabits, setSelectedHabits] = useState<string[]>([HABIT_SUGGESTIONS[0]]);
  const [customHabit, setCustomHabit] = useState("");

  const acceptedInsights = insights.filter(
    (i) => i.status === "accepted" || i.status === "revised"
  );

  const downloadIcs = () => {
    const ics = generatePlanIcs(plans);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anvay-future-architect-plan.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const totalActions = plans.reduce((sum, p) => sum + p.weeklyActions.length, 0);
  const completedActions = plans.reduce(
    (sum, p) => sum + p.weeklyActions.filter((a) => a.completed).length,
    0
  );

  return (
    <div className="animate-fade-up space-y-8">
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1
              className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ color: "var(--text-primary)" }}
            >
              Future Architect
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
              Turn validated lessons ({acceptedInsights.length} accepted/revised insight(s)) into a realistic next-year plan.
            </p>
          </div>
          {plans.length > 0 && (
            <button
              type="button"
              onClick={downloadIcs}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-card)",
                color: "var(--accent-emerald-text)",
              }}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Export Calendar (.ics)
            </button>
          )}
        </div>

        <div className="editorial-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="plan-constraints" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Realistic constraints (time, budget, energy, commitments)
            </label>
            <input
              id="plan-constraints"
              type="text"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g. Max 5 hrs/week on side projects, no weekend work"
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm"
              style={{
                backgroundColor: "var(--bg-canvas-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => onGeneratePlans(constraints.trim() || undefined)}
            disabled={acceptedInsights.length === 0 || isPlanning}
            className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
            style={{ backgroundColor: "var(--accent-emerald)" }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isPlanning
              ? "Building Plan…"
              : plans.length > 0
                ? "Regenerate Blueprint"
                : "Generate Next-Year Plan"}
          </button>
        </div>

        {planError && <AlertBanner variant="error" title="Planning Error" message={planError} />}
        {isPlanning && <LoadingPanel label="Designing 3 strategic priorities, Q1–Q4 roadmap, and action plans…" />}

        {!isPlanning && acceptedInsights.length === 0 && (
          <EmptyState
            icon={<Compass className="h-6 w-6" aria-hidden="true" />}
            title="Accept or revise at least one insight first"
            description="Future Architect only builds plans from validated insights. Visit Overview or AI Courtroom to accept or revise insights."
          />
        )}

        {/* 3 Color-Coded Strategic Priority Cards matching mockup */}
        {!isPlanning && priorities.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {priorities.slice(0, 3).map((pr, idx) => {
              const pStyle = PRIORITY_STYLES[idx % PRIORITY_STYLES.length];
              return (
                <article
                  key={pr.id}
                  className="rounded-2xl border p-5 space-y-3 flex flex-col justify-between"
                  style={{
                    backgroundColor: pStyle.bg,
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 font-mono text-xs font-bold dark:bg-black/25"
                        style={{ color: pStyle.accent }}
                      >
                        {pr.rank}
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: pStyle.accent }}>
                        {pr.quarterFocus}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
                      {pr.title}
                    </h2>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {pr.summary}
                    </p>
                    <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {pr.rationale}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {pr.evidenceIds.map((id) => (
                        <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onUpdatePriorityStatus(pr.id, "accepted")}
                      className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold dark:bg-black/25"
                      style={{
                        color: "var(--accent-emerald-text)",
                        opacity: pr.status === "accepted" ? 1 : 0.75,
                      }}
                    >
                      <CheckCircle2 className="h-3 w-3" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdatePriorityStatus(pr.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium dark:bg-black/20"
                      style={{
                        color: "var(--accent-rose-text)",
                        opacity: pr.status === "rejected" ? 1 : 0.75,
                      }}
                    >
                      <XCircle className="h-3 w-3" /> Reject
                    </button>
                    <span className="ml-auto text-[10px] font-medium uppercase" style={{ color: "var(--text-muted)" }}>
                      {pr.status}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Tabbed Roadmap / Milestones / Weekly Habits / Metrics / Risks matching mockup */}
        {!isPlanning && (quarters.length > 0 || plans.length > 0) && (
          <section className="editorial-card rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5" role="tablist">
                {(
                  [
                    ["roadmap", "Roadmap"],
                    ["milestones", "Action Plans"],
                    ["habits", "Weekly Habits"],
                    ["metrics", "Success Metrics"],
                    ["risks", "Obstacles & Contingencies"],
                  ] as Array<[TabKey, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === key}
                    onClick={() => setActiveTab(key)}
                    className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      activeTab === key
                        ? { backgroundColor: "var(--accent-emerald)", color: "#fff" }
                        : { backgroundColor: "var(--bg-muted)", color: "var(--text-secondary)" }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                Progress: {completedActions}/{totalActions} actions
              </span>
            </div>

            {/* Q1 -> Q4 Roadmap */}
            {activeTab === "roadmap" && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(quarters.length > 0
                  ? quarters
                  : (["Q1", "Q2", "Q3", "Q4"] as const).map((q) => ({
                      quarter: q,
                      theme: "Regenerate to populate quarterly milestones",
                      deliverables: [],
                      evidenceIds: [],
                    }))
                ).map((q) => (
                  <div
                    key={q.quarter}
                    className="rounded-xl border p-4 space-y-2"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-canvas-elevated)",
                    }}
                  >
                    <p
                      className="font-mono text-xs font-bold"
                      style={{ color: "var(--accent-emerald-text)" }}
                    >
                      {q.quarter}
                    </p>
                    <h3 className="font-editorial text-lg font-medium" style={{ color: "var(--text-primary)" }}>
                      {q.theme}
                    </h3>
                    <ul className="list-disc space-y-1 pl-4 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {q.deliverables.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {q.evidenceIds.map((id) => (
                        <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Action Plans with completion tracking + edit/add/delete */}
            {activeTab === "milestones" && (
              <div className="grid gap-4 lg:grid-cols-3">
                {plans.map((plan) => (
                  <article
                    key={plan.id}
                    className="rounded-xl border p-4 space-y-3"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-canvas-elevated)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase"
                        style={{
                          backgroundColor: "var(--accent-emerald-soft)",
                          color: "var(--accent-emerald-text)",
                        }}
                      >
                        {plan.horizon}
                      </span>
                      <div className="flex items-center gap-2">
                        {plan.reviewDate && (
                          <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                            {plan.reviewDate}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeletePlan(plan.id)}
                          aria-label={`Delete plan ${plan.goal}`}
                          style={{ color: "var(--text-muted)" }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={plan.goal}
                      onChange={(e) => onUpdatePlanGoal(plan.id, e.target.value)}
                      aria-label="Edit plan goal"
                      className="w-full rounded-lg border border-transparent bg-transparent font-editorial text-lg font-medium focus:border-[#1f5c45] focus:px-2"
                      style={{ color: "var(--text-primary)" }}
                    />
                    <ul className="space-y-1.5">
                      {plan.weeklyActions.map((act) => (
                        <li key={act.id} className="flex items-start gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleAction(plan.id, act.id)}
                            className="flex flex-1 items-start gap-2 rounded-lg border p-2 text-left text-xs"
                            style={{
                              borderColor: "var(--border-subtle)",
                              backgroundColor: act.completed
                                ? "var(--accent-emerald-soft)"
                                : "var(--bg-card)",
                              textDecoration: act.completed ? "line-through" : "none",
                            }}
                          >
                            {act.completed ? (
                              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-emerald)" }} />
                            ) : (
                              <Square className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--text-muted)" }} />
                            )}
                            <span>{act.title}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAction(plan.id, act.id)}
                            aria-label={`Remove ${act.title}`}
                            className="mt-2 p-1"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <form
                      className="flex gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const draft = (newActionDrafts[plan.id] ?? "").trim();
                        if (!draft) return;
                        onAddAction(plan.id, draft, "Custom", "Weekly");
                        setNewActionDrafts((p) => ({ ...p, [plan.id]: "" }));
                      }}
                    >
                      <input
                        type="text"
                        value={newActionDrafts[plan.id] ?? ""}
                        onChange={(e) =>
                          setNewActionDrafts((p) => ({ ...p, [plan.id]: e.target.value }))
                        }
                        placeholder="Add action…"
                        className="flex-1 rounded-lg border px-2 py-1 text-xs"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border-subtle)",
                        }}
                      />
                      <button
                        type="submit"
                        aria-label="Add action"
                        className="rounded-lg px-2 py-1 text-white"
                        style={{ backgroundColor: "var(--accent-emerald)" }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </article>
                ))}
              </div>
            )}

            {activeTab === "habits" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {plans.flatMap((p) =>
                  (p.weeklyHabits?.length ? p.weeklyHabits : p.weeklyActions.map((a) => `${a.title} (${a.cadence})`)).map(
                    (habit, idx) => (
                      <div
                        key={`${p.id}-h-${idx}`}
                        className="rounded-xl border p-3.5 text-sm"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-canvas-elevated)",
                        }}
                      >
                        {habit}
                      </div>
                    )
                  )
                )}
              </div>
            )}

            {activeTab === "metrics" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {plans.flatMap((p) =>
                  (p.successIndicators?.length ? p.successIndicators : p.milestones).map(
                    (metric, idx) => (
                      <div
                        key={`${p.id}-m-${idx}`}
                        className="rounded-xl border p-3.5 text-sm"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--accent-emerald-soft)",
                          color: "var(--accent-emerald-text)",
                        }}
                      >
                        {metric}
                      </div>
                    )
                  )
                )}
              </div>
            )}

            {activeTab === "risks" && (
              <div className="grid gap-4 md:grid-cols-2">
                {plans.map((p) => (
                  <div
                    key={`${p.id}-r`}
                    className="rounded-xl border p-4 space-y-2 text-xs"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-canvas-elevated)",
                    }}
                  >
                    <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {p.goal}
                    </p>
                    <p className="font-semibold" style={{ color: "var(--accent-amber-text)" }}>
                      Potential Obstacles
                    </p>
                    <ul className="list-disc space-y-1 pl-4" style={{ color: "var(--text-secondary)" }}>
                      {(p.obstacles?.length ? p.obstacles : p.resourceConstraints).map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ul>
                    {p.contingencyPlans && p.contingencyPlans.length > 0 && (
                      <>
                        <p className="pt-1 font-semibold" style={{ color: "var(--accent-emerald-text)" }}>
                          Contingency Plans
                        </p>
                        <ul className="list-disc space-y-1 pl-4" style={{ color: "var(--text-secondary)" }}>
                          {p.contingencyPlans.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </section>

      {/* Alternate Futures */}
      <section className="space-y-4 border-t pt-7" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <h2 className="font-editorial flex items-center gap-2 text-2xl font-medium" style={{ color: "var(--text-primary)" }}>
            <GitBranch className="h-5 w-5" style={{ color: "var(--accent-emerald)" }} />
            Alternate Futures
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
            Hypothetical &ldquo;what if&rdquo; scenarios based on changing habits. Never presented as certain predictions.
          </p>
        </div>

        <div className="editorial-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {HABIT_SUGGESTIONS.map((habit) => {
              const active = selectedHabits.includes(habit);
              return (
                <button
                  key={habit}
                  type="button"
                  onClick={() =>
                    setSelectedHabits((prev) =>
                      prev.includes(habit)
                        ? prev.filter((h) => h !== habit)
                        : [...prev, habit]
                    )
                  }
                  className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
                  style={
                    active
                      ? { backgroundColor: "var(--accent-emerald)", color: "#fff", borderColor: "var(--accent-emerald)" }
                      : { backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }
                  }
                >
                  {habit}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={customHabit}
              onChange={(e) => setCustomHabit(e.target.value)}
              placeholder="Add custom habit change…"
              className="min-w-[200px] flex-1 rounded-xl border px-3 py-2 text-xs"
              style={{
                backgroundColor: "var(--bg-canvas-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (customHabit.trim()) {
                  setSelectedHabits((p) => [...p, customHabit.trim()]);
                  setCustomHabit("");
                }
              }}
              className="rounded-xl border px-3.5 py-2 text-xs font-medium"
              style={{ borderColor: "var(--border-strong)" }}
            >
              Add
            </button>
            <button
              type="button"
              onClick={() =>
                onExploreAlternateFutures(selectedHabits, constraints.trim() || undefined)
              }
              disabled={evidence.length === 0 || selectedHabits.length === 0 || isSimulating}
              className="rounded-full px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              {isSimulating ? "Exploring…" : "Explore Scenarios"}
            </button>
          </div>
          {scenarioError && <AlertBanner variant="error" title="Scenario Error" message={scenarioError} />}
        </div>

        {!isSimulating && scenarios.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {scenarios.map((scn) => (
              <article key={scn.id} className="editorial-card rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
                    {scn.title}
                  </h3>
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: "var(--accent-amber-soft)",
                      color: "var(--accent-amber-text)",
                    }}
                  >
                    <AlertTriangle className="h-3 w-3" /> Not a Prediction
                  </span>
                </div>
                <p style={{ color: "var(--text-secondary)" }}>{scn.uncertaintyNote}</p>
                <div className="flex flex-wrap gap-1.5">
                  {scn.evidenceIds.map((id) => (
                    <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
