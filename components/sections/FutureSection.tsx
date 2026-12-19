"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckSquare,
  Compass,
  GitBranch,
  Sparkles,
  Square,
} from "lucide-react";
import { generatePlanIcs } from "@/lib/evidence-utils";
import type {
  ActionPlanItem,
  AlternateScenario,
  Evidence,
  Insight,
} from "@/lib/types";
import {
  AlertBanner,
  CitationChip,
  EmptyState,
  LoadingPanel,
} from "@/components/ui/Badges";

const HABIT_SUGGESTIONS = [
  "Strict 6:30pm workday shutdown rule",
  "Weekly dining & delivery spending cap under $250/month",
  "Limit active side projects to one scoped v1 release at a time",
  "Weekly Friday deep-focus block with no meetings",
];

export function FutureSection({
  evidence,
  insights,
  plans,
  scenarios,
  isPlanning,
  isSimulating,
  planError,
  scenarioError,
  onGeneratePlans,
  onToggleAction,
  onUpdatePlanGoal,
  onExploreAlternateFutures,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  insights: Insight[];
  plans: ActionPlanItem[];
  scenarios: AlternateScenario[];
  isPlanning: boolean;
  isSimulating: boolean;
  planError: string | null;
  scenarioError: string | null;
  onGeneratePlans: (constraints?: string) => Promise<void>;
  onToggleAction: (planId: string, actionId: string) => void;
  onUpdatePlanGoal: (planId: string, newGoal: string) => void;
  onExploreAlternateFutures: (selectedHabits: string[], constraints?: string) => Promise<void>;
  onInspectEvidence: (id: string) => void;
}) {
  const [constraints, setConstraints] = useState("");
  const [selectedHabits, setSelectedHabits] = useState<string[]>([
    HABIT_SUGGESTIONS[0],
  ]);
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

  const toggleHabit = (habit: string) => {
    setSelectedHabits((prev) =>
      prev.includes(habit) ? prev.filter((h) => h !== habit) : [...prev, habit]
    );
  };

  const addCustomHabit = () => {
    const trimmed = customHabit.trim();
    if (!trimmed) return;
    if (!selectedHabits.includes(trimmed)) {
      setSelectedHabits((prev) => [...prev, trimmed]);
    }
    setCustomHabit("");
  };

  const totalActions = plans.reduce((sum, p) => sum + p.weeklyActions.length, 0);
  const completedActions = plans.reduce(
    (sum, p) => sum + p.weeklyActions.filter((a) => a.completed).length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Future Architect */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">
              Future Architect
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Personalized 30-day, 90-day, and annual action plans generated strictly from your <strong>accepted or revised</strong> insights ({acceptedInsights.length} eligible).
            </p>
          </div>
          {plans.length > 0 && (
            <button
              type="button"
              onClick={downloadIcs}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Download Calendar (.ics)
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="plan-constraints"
              className="block text-xs font-medium text-slate-300"
            >
              Resource constraints (time, budget, energy, commitments)
            </label>
            <input
              id="plan-constraints"
              type="text"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g. Max 5 hrs/week on side projects, no weekend work, $150/month learning budget"
              className="mt-1.5 w-full rounded-xl border border-[#2d3d64] bg-[#0c1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <button
            type="button"
            onClick={() => onGeneratePlans(constraints.trim() || undefined)}
            disabled={acceptedInsights.length === 0 || isPlanning}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isPlanning ? "Generating Plans…" : plans.length > 0 ? "Regenerate Plans" : "Generate 30 / 90 / Annual Plan"}
          </button>
        </div>

        {planError && <AlertBanner variant="error" title="Planning Error" message={planError} />}

        {isPlanning && (
          <LoadingPanel label="Designing 30-day, 90-day, and annual action plans from accepted insights…" />
        )}

        {!isPlanning && acceptedInsights.length === 0 && (
          <EmptyState
            icon={<Compass className="h-6 w-6" aria-hidden="true" />}
            title="Accept or revise at least one insight first"
            description="Future Architect refuses to plan from unreviewed or rejected claims. Visit Overview or AI Courtroom to accept or revise insights."
          />
        )}

        {!isPlanning && plans.length > 0 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#1f2b48] bg-[#0e1527] px-4 py-3 text-xs text-slate-300 flex items-center justify-between gap-4">
              <span>
                Action completion progress:{" "}
                <strong className="font-mono text-emerald-300">
                  {completedActions}/{totalActions}
                </strong>
              </span>
              <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{
                    width: `${totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {plans.map((plan) => {
                const horizonLabel =
                  plan.horizon === "30d"
                    ? "30-Day Sprint"
                    : plan.horizon === "90d"
                      ? "90-Day Horizon"
                      : "Annual Arc";
                return (
                  <article
                    key={plan.id}
                    className="flex flex-col rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-200">
                        {horizonLabel}
                      </span>
                      {plan.reviewDate && (
                        <span className="font-mono text-[11px] text-sky-300">
                          Review: {plan.reviewDate}
                        </span>
                      )}
                    </div>

                    <div>
                      <label className="sr-only" htmlFor={`goal-${plan.id}`}>
                        Edit plan goal
                      </label>
                      <input
                        id={`goal-${plan.id}`}
                        type="text"
                        value={plan.goal}
                        onChange={(e) => onUpdatePlanGoal(plan.id, e.target.value)}
                        className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-base font-semibold text-slate-50 hover:border-[#2d3d64] focus:border-violet-500 focus:bg-[#0c1324]"
                      />
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                        {plan.rationale}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Weekly Actions
                      </p>
                      <ul className="space-y-1.5">
                        {plan.weeklyActions.map((act) => (
                          <li key={act.id}>
                            <button
                              type="button"
                              onClick={() => onToggleAction(plan.id, act.id)}
                              className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                                act.completed
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100 line-through opacity-80"
                                  : "border-[#1f2b48] bg-[#0c1324] text-slate-200 hover:border-[#2d3d64]"
                              }`}
                            >
                              {act.completed ? (
                                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                              ) : (
                                <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                              )}
                              <span>
                                <strong className="font-mono text-[10px] text-violet-300">
                                  {act.weekLabel}
                                </strong>{" "}
                                — {act.title}{" "}
                                <span className="text-slate-400">({act.cadence})</span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-slate-300">Milestones</p>
                      <ul className="list-disc space-y-1 pl-4 text-slate-400">
                        {plan.milestones.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>

                    {plan.resourceConstraints.length > 0 && (
                      <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                        <strong>Constraints:</strong> {plan.resourceConstraints.join(" · ")}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 border-t border-[#1f2b48] pt-3">
                      {plan.evidenceIds.map((id) => (
                        <CitationChip
                          key={id}
                          id={id}
                          onClick={onInspectEvidence}
                        />
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Alternate Futures */}
      <section className="space-y-4 border-t border-[#1f2b48] pt-8">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-50">
            <GitBranch className="h-5 w-5 text-violet-400" aria-hidden="true" />
            Alternate Futures
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore hypothetical &ldquo;what if&rdquo; scenarios based on changing selected habits or commitments. Scenarios are <strong>not predictions</strong> — assumptions and limitations are explicitly disclosed.
          </p>
        </div>

        <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {HABIT_SUGGESTIONS.map((habit) => {
              const active = selectedHabits.includes(habit);
              return (
                <button
                  key={habit}
                  type="button"
                  onClick={() => toggleHabit(habit)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-violet-400/60 bg-violet-500/20 text-violet-100"
                      : "border-[#2d3d64] bg-[#0c1324] text-slate-300 hover:border-violet-500/40"
                  }`}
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
              placeholder="Add custom habit or commitment change…"
              aria-label="Custom habit change"
              className="flex-1 min-w-[220px] rounded-xl border border-[#2d3d64] bg-[#0c1324] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={addCustomHabit}
              className="rounded-xl border border-[#2d3d64] bg-[#0c1324] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#1a2542]"
            >
              Add Habit
            </button>
            <button
              type="button"
              onClick={() =>
                onExploreAlternateFutures(selectedHabits, constraints.trim() || undefined)
              }
              disabled={
                evidence.length === 0 || selectedHabits.length === 0 || isSimulating
              }
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
            >
              {isSimulating ? "Simulating…" : "Explore Hypothetical Scenarios"}
            </button>
          </div>

          {scenarioError && (
            <AlertBanner variant="error" title="Scenario Error" message={scenarioError} />
          )}
        </div>

        {isSimulating && (
          <LoadingPanel label="Generating hypothetical alternate futures with explicit assumptions and uncertainty notes…" />
        )}

        {!isSimulating && scenarios.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {scenarios.map((scn) => (
              <article
                key={scn.id}
                className="rounded-2xl border border-[#243252] bg-[#11192e] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-100">{scn.title}</h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-200">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Hypothetical · Not a Prediction
                  </span>
                </div>

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-slate-200">Plausible paths</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-300">
                      {scn.plausiblePaths.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200">Key assumptions</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-400">
                      {scn.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200">Tradeoffs</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-400">
                      {scn.tradeoffs.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200">Limitations</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-400">
                      {scn.limitations.map((l, i) => (
                        <li key={i}>{l}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="rounded-lg border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                  <strong>Uncertainty:</strong> {scn.uncertaintyNote}
                </p>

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
