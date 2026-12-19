"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Fingerprint, Info } from "lucide-react";
import { computeLifeFingerprint } from "@/lib/evidence-utils";
import type { DatasetStats, Evidence } from "@/lib/types";
import { CategoryChip, CitationChip, EmptyState } from "@/components/ui/Badges";

const PALETTE = [
  "#1f5c45",
  "#4c7c9b",
  "#c27d38",
  "#7b669e",
  "#b85468",
  "#5a8f7b",
  "#8c7a5b",
];

export function LifeFingerprintSection({
  evidence,
  stats,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  stats: DatasetStats;
  onInspectEvidence: (id: string) => void;
}) {
  const dimensions = useMemo(() => computeLifeFingerprint(evidence), [evidence]);
  const [selectedFilter, setSelectedFilter] = useState<{
    type: "month" | "dimension" | "category";
    value: string;
  } | null>(null);

  const donutData = useMemo(
    () =>
      Object.entries(stats.categoryCounts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
    [stats.categoryCounts]
  );

  // Build 12x4 calendar heatmap cells representing weekly buckets across the primary year
  const heatmapGrid = useMemo(() => {
    const year = stats.year ?? 2026;
    const byMonthWeek = new Map<string, number>();
    for (const rec of evidence) {
      if (!rec.date || !rec.date.startsWith(`${year}-`)) continue;
      const month = Number(rec.date.slice(5, 7)); // 1-12
      const day = Number(rec.date.slice(8, 10));
      const week = Math.min(4, Math.ceil(day / 7)); // 1-4
      const key = `${month}-${week}`;
      byMonthWeek.set(key, (byMonthWeek.get(key) ?? 0) + 1);
    }
    return stats.monthly.map((m, idx) => ({
      monthKey: m.month,
      label: m.label,
      total: m.count,
      cells: [1, 2, 3, 4].map((w) => ({
        week: w,
        count: byMonthWeek.get(`${idx + 1}-${w}`) ?? 0,
      })),
    }));
  }, [evidence, stats]);

  const drilldownRecords = useMemo(() => {
    if (!selectedFilter) return [];
    if (selectedFilter.type === "month") {
      return evidence.filter((e) => e.date?.startsWith(selectedFilter.value));
    }
    if (selectedFilter.type === "category") {
      return evidence.filter((e) => e.category === selectedFilter.value);
    }
    const dim = dimensions.find((d) => d.dimension === selectedFilter.value);
    const idSet = new Set(dim?.evidenceIds ?? []);
    return evidence.filter((e) => idSet.has(e.id));
  }, [selectedFilter, evidence, dimensions]);

  if (evidence.length === 0) {
    return (
      <div className="space-y-4">
        <h1
          className="font-editorial text-3xl font-semibold"
          style={{ color: "var(--text-primary)" }}
        >
          Life Fingerprint
        </h1>
        <EmptyState
          icon={<Fingerprint className="h-6 w-6" aria-hidden="true" />}
          title="No records to map yet"
          description="Import evidence or load the synthetic demo dataset to view your 6-dimension evidence density radar, year heatmap, and category distribution."
        />
      </div>
    );
  }

  const heatColor = (count: number) => {
    if (count === 0) return "var(--bg-muted)";
    if (count === 1) return "#b7decb";
    if (count === 2) return "#6bb896";
    return "#1f5c45";
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            Life Fingerprint
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            A multi-dimensional view of your documented year across six dimensions.
          </p>
        </div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            color: "var(--text-muted)",
          }}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Relative record density — never fabricated emotional scores
        </span>
      </div>

      {/* Main Radar + Heatmap + Donut grid matching mockup */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 6-Dimension Radar */}
        <section className="editorial-card rounded-2xl p-6 lg:col-span-6 space-y-3">
          <div>
            <h2 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
              Evidence Density by Dimension
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Click any dimension below to inspect its supporting records.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={dimensions}>
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                />
                <Radar
                  name="Relative Density %"
                  dataKey="densityPercent"
                  stroke="#1f5c45"
                  strokeWidth={2}
                  fill="#2f8564"
                  fillOpacity={0.28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "12px",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {dimensions.map((d) => (
              <button
                key={d.dimension}
                type="button"
                onClick={() =>
                  setSelectedFilter({ type: "dimension", value: d.dimension })
                }
                className="rounded-xl border px-3 py-2 text-left text-xs transition-colors"
                style={{
                  borderColor:
                    selectedFilter?.type === "dimension" &&
                    selectedFilter.value === d.dimension
                      ? "var(--accent-emerald)"
                      : "var(--border-subtle)",
                  backgroundColor: "var(--bg-canvas-elevated)",
                }}
              >
                <p className="font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                  {d.dimension}
                </p>
                <p
                  className="mt-0.5 font-mono text-[11px]"
                  style={{
                    color: d.sufficient
                      ? "var(--accent-emerald-text)"
                      : "var(--accent-amber-text)",
                  }}
                >
                  {d.count === 0
                    ? "No data"
                    : `${d.count} rec (${d.sharePercent}%)${d.sufficient ? "" : " · low"}`}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Right column: Calendar Heatmap + Category Donut */}
        <div className="space-y-5 lg:col-span-6">
          <section className="editorial-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
                Your Year at a Glance {stats.year ? `(${stats.year})` : ""}
              </h2>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                Click a month
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
              {heatmapGrid.map((col) => (
                <button
                  key={col.monthKey}
                  type="button"
                  onClick={() =>
                    setSelectedFilter({ type: "month", value: col.monthKey })
                  }
                  className="flex flex-col items-center gap-1 rounded-lg p-1 transition-opacity hover:opacity-80"
                  style={{
                    outline:
                      selectedFilter?.type === "month" &&
                      selectedFilter.value === col.monthKey
                        ? "2px solid var(--accent-emerald)"
                        : "none",
                  }}
                  aria-label={`Inspect ${col.label} (${col.total} records)`}
                >
                  <span className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
                    {col.label}
                  </span>
                  <div className="flex flex-col gap-1">
                    {col.cells.map((cell) => (
                      <span
                        key={cell.week}
                        className="block h-4 w-4 rounded-[4px]"
                        style={{ backgroundColor: heatColor(cell.count) }}
                        title={`${col.monthKey} W${cell.week}: ${cell.count} record(s)`}
                      />
                    ))}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Blank cells indicate no imported records for that period — never proof that nothing happened.
            </p>
          </section>

          <section className="editorial-card rounded-2xl p-6 space-y-3">
            <h2 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
              Category Distribution
            </h2>
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={2}
                      onClick={(entry) =>
                        entry?.name &&
                        setSelectedFilter({ type: "category", value: String(entry.name) })
                      }
                    >
                      {donutData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PALETTE[idx % PALETTE.length]}
                          className="cursor-pointer"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border-subtle)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5 text-xs">
                {donutData.map((d, idx) => {
                  const pct = Math.round((d.value / Math.max(1, stats.totalRecords)) * 100);
                  return (
                    <li key={d.name}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFilter({ type: "category", value: d.name })
                        }
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:opacity-80"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                          />
                          {d.name}
                        </span>
                        <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                          {pct}% ({d.value})
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>
      </div>

      {/* Monthly Volume Trend */}
      <section className="editorial-card rounded-2xl p-6 space-y-3">
        <h2 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
          Monthly Record Trend
        </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" name="Records" fill="#1f5c45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="text-xs" style={{ color: "var(--text-secondary)" }}>
            <summary className="cursor-pointer font-medium hover:underline">
              Accessible data table (monthly counts & recorded spend)
            </summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-left font-mono text-[11px]">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--border-subtle)" }}>
                    <th className="py-1.5 pr-4">Month</th>
                    <th className="py-1.5 pr-4">Records</th>
                    <th className="py-1.5 pr-4">Public</th>
                    <th className="py-1.5 pr-4">Private</th>
                    <th className="py-1.5 pr-4">Sensitive</th>
                    <th className="py-1.5">Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.monthly.map((m) => (
                    <tr key={m.month} className="border-b" style={{ borderColor: "var(--border-subtle)" }}>
                      <td className="py-1 pr-4">{m.month}</td>
                      <td className="py-1 pr-4">{m.count}</td>
                      <td className="py-1 pr-4">{m.publicCount}</td>
                      <td className="py-1 pr-4">{m.privateCount}</td>
                      <td className="py-1 pr-4">{m.sensitiveCount}</td>
                      <td className="py-1">${m.expenseTotal.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
      </section>

      {/* Interactive Drilldown Drawer/Panel */}
      {selectedFilter && (
        <section className="editorial-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-editorial text-lg font-medium" style={{ color: "var(--text-primary)" }}>
              Supporting Records · {selectedFilter.type}:{" "}
              <span style={{ color: "var(--accent-emerald-text)" }}>
                {selectedFilter.value}
              </span>{" "}
              ({drilldownRecords.length})
            </h3>
            <button
              type="button"
              onClick={() => setSelectedFilter(null)}
              className="rounded-lg border px-2.5 py-1 text-xs"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              Clear filter
            </button>
          </div>
          {drilldownRecords.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              No records documented for {selectedFilter.value}. Missing records are not proof that nothing occurred.
            </p>
          ) : (
            <div className="grid gap-2.5 md:grid-cols-2">
              {drilldownRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border p-3.5 text-xs space-y-1.5"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-canvas-elevated)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold" style={{ color: "var(--text-primary)" }}>
                        {rec.date ?? "Undated"}
                      </span>
                      <CategoryChip category={rec.category} />
                    </div>
                    <CitationChip id={rec.id} onClick={onInspectEvidence} />
                  </div>
                  <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    &ldquo;{rec.excerpt}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
