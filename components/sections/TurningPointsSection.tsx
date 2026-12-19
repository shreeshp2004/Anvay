"use client";

import { useState } from "react";
import { AlertTriangle, Award, Compass, Flag, Repeat } from "lucide-react";
import type { ButterflyConnection, TurningPoint } from "@/lib/types";
import { CitationChip, ConfidenceBadge, EmptyState } from "@/components/ui/Badges";
import { ButterflyEffectGraph } from "@/components/sections/ButterflyEffectSection";

const KIND_ICON = {
  milestone: Award,
  behavior_shift: Repeat,
  decision: Compass,
  pattern: Flag,
  setback: AlertTriangle,
};

export function TurningPointsSection({
  turningPoints,
  connections,
  onInspectEvidence,
}: {
  turningPoints: TurningPoint[];
  connections: ButterflyConnection[];
  onInspectEvidence: (id: string) => void;
}) {
  const [view, setView] = useState<"timeline" | "butterfly">("timeline");

  const sortedPoints = [...turningPoints].sort((a, b) =>
    (a.date ?? "9999-99-99").localeCompare(b.date ?? "9999-99-99")
  );

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            Turning Points
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Key moments, decisions, and shifts that shaped your year.
          </p>
        </div>

        {/* Toggle matching reference middle-right frame */}
        <div
          className="inline-flex rounded-full border p-1"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setView("timeline")}
            className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
            style={
              view === "timeline"
                ? { backgroundColor: "var(--accent-emerald)", color: "#fff" }
                : { color: "var(--text-secondary)" }
            }
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setView("butterfly")}
            className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
            style={
              view === "butterfly"
                ? { backgroundColor: "var(--accent-emerald)", color: "#fff" }
                : { color: "var(--text-secondary)" }
            }
          >
            Butterfly Effect
          </button>
        </div>
      </div>

      {turningPoints.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" aria-hidden="true" />}
          title="No turning points extracted yet"
          description="Run Gemini Analysis from Overview to identify dated turning points, decisions, and Butterfly Effect connections."
        />
      ) : view === "butterfly" ? (
        <section className="editorial-card rounded-2xl p-6">
          <ButterflyEffectGraph
            turningPoints={sortedPoints}
            connections={connections}
            onInspectEvidence={onInspectEvidence}
          />
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Chronological Timeline */}
          <ol
            className="editorial-card rounded-2xl p-6 space-y-5 lg:col-span-7 border-l-4"
            style={{ borderLeftColor: "var(--accent-emerald)" }}
          >
            {sortedPoints.map((tp) => {
              const Icon = KIND_ICON[tp.kind] ?? Flag;
              return (
                <li
                  key={tp.id}
                  className="flex items-start gap-4 border-b pb-5 last:border-b-0 last:pb-0"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor:
                        tp.kind === "setback"
                          ? "var(--accent-amber-soft)"
                          : "var(--accent-emerald-soft)",
                      color:
                        tp.kind === "setback"
                          ? "var(--accent-amber-text)"
                          : "var(--accent-emerald-text)",
                    }}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {tp.date ?? "Undated"}
                      </span>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-medium uppercase"
                        style={{
                          backgroundColor: "var(--bg-muted)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {tp.kind.replace("_", " ")}
                      </span>
                      <ConfidenceBadge confidence={tp.confidence} />
                    </div>
                    <h2
                      className="font-editorial text-xl font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {tp.title}
                    </h2>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {tp.summary}
                    </p>
                    <p className="text-xs italic" style={{ color: "var(--text-muted)" }}>
                      Impact: {tp.impact}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {tp.evidenceIds.map((id) => (
                        <CitationChip
                          key={id}
                          id={id}
                          onClick={onInspectEvidence}
                        />
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Right compact Butterfly Effect card matching mockup */}
          <aside className="editorial-card rounded-2xl p-5 lg:col-span-5 space-y-3 h-fit">
            <h2
              className="font-editorial text-xl font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              Butterfly Effect
            </h2>
            <ButterflyEffectGraph
              turningPoints={sortedPoints}
              connections={connections}
              onInspectEvidence={onInspectEvidence}
              compact
            />
          </aside>
        </div>
      )}
    </div>
  );
}
