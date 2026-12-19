"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, CalendarOff, Filter, Milestone } from "lucide-react";
import type { DatasetStats, Evidence, Insight } from "@/lib/types";
import { CitationChip, EmptyState, PrivacyBadge } from "@/components/ui/Badges";

const CATEGORY_COLORS = [
  "#8b5cf6",
  "#38bdf8",
  "#10b981",
  "#f59e0b",
  "#f43f5e",
  "#6366f1",
  "#14b8a6",
  "#a855f7",
];

export function TimelineSection({
  evidence,
  stats,
  insights,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  stats: DatasetStats;
  insights: Insight[];
  onInspectEvidence: (id: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  const categories = useMemo(
    () => Object.keys(stats.categoryCounts).sort(),
    [stats.categoryCounts]
  );

  const categoryChartData = useMemo(
    () =>
      Object.entries(stats.categoryCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
    [stats.categoryCounts]
  );

  const filteredTimeline = useMemo(() => {
    return evidence
      .filter((e) => {
        if (selectedCategory !== "all" && e.category !== selectedCategory)
          return false;
        if (selectedMonth !== "all") {
          if (!e.date || !e.date.startsWith(selectedMonth)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        (a.date ?? "9999-99-99").localeCompare(b.date ?? "9999-99-99")
      );
  }, [evidence, selectedCategory, selectedMonth]);

  const milestoneInsights = useMemo(
    () =>
      insights.filter(
        (i) => i.kind === "achievement" || i.kind === "turning_point"
      ),
    [insights]
  );

  if (evidence.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-50">
          Interactive Year Timeline
        </h1>
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
          title="No timeline evidence yet"
          description="Ingest files or load the synthetic demo dataset to view deterministic monthly activity, evidence coverage, expense sums, and chronological milestones."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            Interactive Year Timeline
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            All numeric charts are calculated deterministically in TypeScript from your ledger — zero fabricated productivity, happiness, or energy scores.
          </p>
        </div>
        <div className="rounded-xl border border-[#1f2b48] bg-[#11192e] px-3.5 py-2 text-xs text-slate-300">
          Evidence Coverage:{" "}
          <strong className="font-mono text-violet-300">
            {stats.coveragePercent}%
          </strong>{" "}
          ({12 - stats.missingMonths.length}/12 months)
          {stats.expenseRecordCount > 0 && (
            <>
              {" · "}Recorded Expenses:{" "}
              <strong className="font-mono text-emerald-300">
                ${stats.totalExpenses.toLocaleString()}
              </strong>
            </>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Monthly Evidence Volume {stats.year ? `(${stats.year})` : ""}
              </h2>
              <p className="text-xs text-slate-400">
                Public vs. private record counts per month
              </p>
            </div>
            {stats.missingMonths.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-200">
                <CalendarOff className="h-3 w-3" aria-hidden="true" />
                {stats.missingMonths.length} missing month(s)
              </span>
            )}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly}>
                <CartesianGrid stroke="#1f2b48" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#a8b5cf", fontSize: 12 }}
                  axisLine={{ stroke: "#1f2b48" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#a8b5cf", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1527",
                    borderColor: "#2d3d64",
                    borderRadius: "12px",
                    color: "#f1f5f9",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="publicCount"
                  stackId="a"
                  name="Public Records"
                  fill="#8b5cf6"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="privateCount"
                  stackId="a"
                  name="Private Records"
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5">
          <h2 className="text-sm font-semibold text-slate-100">
            Records by Category
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Exact counts across {categories.length} category bucket(s)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#1f2b48" strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "#a8b5cf", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={80}
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1527",
                    borderColor: "#2d3d64",
                    borderRadius: "12px",
                    color: "#f1f5f9",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" name="Records" radius={[0, 6, 6, 0]}>
                  {categoryChartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Expense Chart (only if real numeric amount records exist) */}
      {stats.expenseRecordCount > 0 && (
        <section className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Documented Monthly Spend (Exact Ledger Sum)
            </h2>
            <p className="text-xs text-slate-400">
              Computed strictly from numeric amount fields across {stats.expenseRecordCount} expense record(s). Missing months show $0 (no data recorded).
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly}>
                <CartesianGrid stroke="#1f2b48" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#a8b5cf", fontSize: 12 }}
                  axisLine={{ stroke: "#1f2b48" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#a8b5cf", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0e1527",
                    borderColor: "#2d3d64",
                    borderRadius: "12px",
                    color: "#f1f5f9",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="expenseTotal"
                  name="Recorded Amount"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Milestone Cards from Gemini Insights */}
      {milestoneInsights.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Milestone className="h-4 w-4 text-violet-400" aria-hidden="true" />
            Identified Achievements & Turning Points
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {milestoneInsights.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-violet-500/25 bg-[#11192e] p-4 space-y-2"
              >
                <span className="inline-block rounded bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium uppercase text-violet-300">
                  {m.kind?.replace("_", " ")}
                </span>
                <h3 className="text-sm font-semibold text-slate-100">{m.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{m.conclusion}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.supportingEvidenceIds.map((id) => (
                    <CitationChip
                      key={id}
                      id={id}
                      tone="support"
                      onClick={onInspectEvidence}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filters + Chronological Timeline */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Filter className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Chronological Timeline ({filteredTimeline.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter timeline by month"
              className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-3 py-1.5 text-xs text-slate-200"
            >
              <option value="all">All months</option>
              {stats.monthly.map((m) => (
                <option key={m.month} value={m.month}>
                  {m.month} ({m.count})
                </option>
              ))}
            </select>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter timeline by category"
              className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-3 py-1.5 text-xs text-slate-200"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ol className="relative space-y-3 border-l border-[#243252] pl-5">
          {filteredTimeline.map((item) => (
            <li key={item.id} className="relative">
              <span
                className={`absolute -left-[25px] top-3 h-2.5 w-2.5 rounded-full border-2 border-[#060913] ${
                  item.isPrivate ? "bg-rose-400" : "bg-violet-400"
                }`}
                aria-hidden="true"
              />
              <div className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-300">
                      {item.date ?? "Undated"}
                    </span>
                    <span className="rounded-md border border-[#2d3d64] bg-[#0c1324] px-2 py-0.5 text-[11px] text-slate-200">
                      {item.category}
                    </span>
                    <PrivacyBadge isPrivate={item.isPrivate} />
                    {typeof item.amount === "number" && (
                      <span className="font-mono text-xs text-emerald-300">
                        {item.currency ? `${item.currency} ` : ""}
                        {item.amount}
                      </span>
                    )}
                  </div>
                  <CitationChip id={item.id} onClick={onInspectEvidence} />
                </div>
                <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                  &ldquo;{item.excerpt}&rdquo;
                </p>
                <p className="mt-1 text-xs text-slate-400">{item.observation}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
