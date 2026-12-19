"use client";

import { useState } from "react";
import { GitBranch, Info } from "lucide-react";
import type { ButterflyConnection, TurningPoint } from "@/lib/types";
import { CitationChip, EmptyState } from "@/components/ui/Badges";

const RELATION_META = {
  correlation: {
    label: "Correlation",
    stroke: "#64748b",
    dash: "5 4",
    bg: "var(--accent-slate-soft)",
    text: "var(--accent-slate)",
  },
  plausible_influence: {
    label: "Plausible Influence",
    stroke: "#b45309",
    dash: "none",
    bg: "var(--accent-amber-soft)",
    text: "var(--accent-amber-text)",
  },
  documented_causation: {
    label: "Documented Causation",
    stroke: "#1f5c45",
    dash: "none",
    bg: "var(--accent-emerald-soft)",
    text: "var(--accent-emerald-text)",
  },
};

export function ButterflyEffectGraph({
  turningPoints,
  connections,
  onInspectEvidence,
  compact = false,
}: {
  turningPoints: TurningPoint[];
  connections: ButterflyConnection[];
  onInspectEvidence: (id: string) => void;
  compact?: boolean;
}) {
  const [selectedConnId, setSelectedConnId] = useState<string | null>(
    connections[0]?.id ?? null
  );

  if (turningPoints.length === 0) {
    return (
      <EmptyState
        icon={<GitBranch className="h-6 w-6" aria-hidden="true" />}
        title="No turning points mapped yet"
        description="Run Gemini Analysis on Overview to discover Turning Points and plausible Butterfly Effect connections grounded in your evidence."
      />
    );
  }

  // Deterministic circular/hub layout for clean readable SVG diagram matching the mockup
  const nodes = turningPoints.slice(0, 8);
  const width = compact ? 420 : 720;
  const height = compact ? 290 : 340;
  const cx = width / 2;
  const cy = height / 2;
  const rx = compact ? 138 : 240;
  const ry = compact ? 92 : 112;

  const positions = new Map<string, { x: number; y: number }>();
  nodes.forEach((node, idx) => {
    if (nodes.length === 1) {
      positions.set(node.id, { x: cx, y: cy });
      return;
    }
    if (nodes.length >= 4 && idx === 1) {
      positions.set(node.id, { x: cx, y: cy });
      return;
    }
    const angle = (idx / nodes.length) * Math.PI * 2 - Math.PI * 0.75;
    positions.set(node.id, {
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  });

  const activeConn =
    connections.find((c) => c.id === selectedConnId) ?? connections[0] ?? null;

  const nodeColor = (kind: TurningPoint["kind"]) => {
    switch (kind) {
      case "milestone":
        return { fill: "var(--accent-emerald-soft)", stroke: "#1f5c45" };
      case "decision":
        return { fill: "var(--accent-amber-soft)", stroke: "#b45309" };
      case "setback":
        return { fill: "var(--accent-rose-soft)", stroke: "#be123c" };
      case "behavior_shift":
        return { fill: "var(--accent-slate-soft)", stroke: "#3b5978" };
      default:
        return { fill: "var(--accent-lavender-soft)", stroke: "#5f4b8b" };
    }
  };

  return (
    <div className="space-y-4">
      {/* Legend distinguishing correlation vs influence vs causation */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(Object.keys(RELATION_META) as Array<keyof typeof RELATION_META>).map((k) => (
          <span
            key={k}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium"
            style={{ backgroundColor: RELATION_META[k].bg, color: RELATION_META[k].text }}
          >
            <span
              className="inline-block h-0.5 w-4"
              style={{
                backgroundColor: RELATION_META[k].stroke,
                borderTop:
                  RELATION_META[k].dash !== "none" ? "2px dashed #64748b" : undefined,
              }}
            />
            {RELATION_META[k].label}
          </span>
        ))}
      </div>

      {/* SVG Network Diagram */}
      <div
        className="overflow-hidden rounded-2xl border p-2"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor: "var(--bg-canvas-elevated)",
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Butterfly Effect event relationship diagram"
        >
          <defs>
            <marker
              id="bf-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L6,3 z" fill="#4c5852" />
            </marker>
          </defs>

          {connections.map((conn) => {
            const from = positions.get(conn.fromEventId);
            const to = positions.get(conn.toEventId);
            if (!from || !to) return null;
            const meta = RELATION_META[conn.relationshipType];
            const isSelected = activeConn?.id === conn.id;
            return (
              <line
                key={conn.id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={meta.stroke}
                strokeWidth={isSelected ? 3 : 1.75}
                strokeDasharray={meta.dash}
                strokeOpacity={isSelected ? 1 : 0.65}
                markerEnd="url(#bf-arrow)"
                className="cursor-pointer transition-all"
                onClick={() => setSelectedConnId(conn.id)}
              />
            );
          })}

          {nodes.map((node) => {
            const pos = positions.get(node.id);
            if (!pos) return null;
            const colors = nodeColor(node.kind);
            const radius = compact ? 38 : 48;
            const shortMonth = node.date ? node.date.slice(0, 7) : node.id;
            const shortTitle =
              node.title.length > 18 ? `${node.title.slice(0, 17)}…` : node.title;
            return (
              <g
                key={node.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                className="cursor-pointer focus:outline-none"
                role="button"
                tabIndex={0}
                aria-label={`Inspect turning point ${node.title} (${shortMonth})`}
                onClick={() =>
                  node.evidenceIds[0] && onInspectEvidence(node.evidenceIds[0])
                }
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && node.evidenceIds[0]) {
                    e.preventDefault();
                    onInspectEvidence(node.evidenceIds[0]);
                  }
                }}
              >
                <circle
                  r={radius}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={2}
                />
                <text
                  textAnchor="middle"
                  y={-6}
                  fill={colors.stroke}
                  fontSize={compact ? 10 : 11}
                  fontWeight={700}
                >
                  {shortMonth}
                </text>
                <text
                  textAnchor="middle"
                  y={10}
                  fill="var(--text-primary)"
                  fontSize={compact ? 9 : 10}
                  fontWeight={500}
                >
                  {shortTitle}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Connection Explanation */}
      {activeConn ? (
        <div
          className="rounded-xl border p-4 text-xs space-y-2"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor: RELATION_META[activeConn.relationshipType].bg,
                color: RELATION_META[activeConn.relationshipType].text,
              }}
            >
              {RELATION_META[activeConn.relationshipType].label}
            </span>
            <span className="font-mono" style={{ color: "var(--text-muted)" }}>
              {activeConn.fromEventId} → {activeConn.toEventId}
            </span>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
            {activeConn.explanation}
          </p>
          <p
            className="flex items-start gap-1.5"
            style={{ color: "var(--text-muted)" }}
          >
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {activeConn.uncertaintyNote}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {activeConn.evidenceIds.map((id) => (
              <CitationChip key={id} id={id} onClick={onInspectEvidence} />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          No cross-event connections were verified with sufficient evidence in this dataset.
        </p>
      )}
    </div>
  );
}

export function ButterflyEffectSection({
  turningPoints,
  connections,
  onInspectEvidence,
}: {
  turningPoints: TurningPoint[];
  connections: ButterflyConnection[];
  onInspectEvidence: (id: string) => void;
}) {
  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <h1
          className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
          style={{ color: "var(--text-primary)" }}
        >
          Butterfly Effect
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Explore potential ripple relationships between turning points. Correlation, plausible influence, and documented causation are strictly distinguished.
        </p>
      </div>

      <section className="editorial-card rounded-2xl p-6">
        <ButterflyEffectGraph
          turningPoints={turningPoints}
          connections={connections}
          onInspectEvidence={onInspectEvidence}
        />
      </section>

      {connections.length > 0 && (
        <section className="space-y-3">
          <h2
            className="font-editorial text-2xl font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            All Mapped Connections ({connections.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {connections.map((conn) => {
              const meta = RELATION_META[conn.relationshipType];
              return (
                <article
                  key={conn.id}
                  className="editorial-card rounded-2xl p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-semibold"
                      style={{ backgroundColor: meta.bg, color: meta.text }}
                    >
                      {meta.label}
                    </span>
                    <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                      {conn.fromEventId} → {conn.toEventId}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {conn.explanation}
                  </p>
                  <p style={{ color: "var(--text-muted)" }}>{conn.uncertaintyNote}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {conn.evidenceIds.map((id) => (
                      <CitationChip key={id} id={id} onClick={onInspectEvidence} />
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
