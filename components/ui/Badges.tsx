"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Info,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  CourtroomVerdictType,
  InsightConfidence,
  InsightStatus,
  IntentionAlignment,
  PrivacyLevel,
} from "@/lib/types";

export function ConfidenceBadge({ confidence }: { confidence: InsightConfidence }) {
  const styles: Record<InsightConfidence, React.CSSProperties> = {
    strong: {
      backgroundColor: "var(--accent-emerald-soft)",
      color: "var(--accent-emerald-text)",
      borderColor: "color-mix(in srgb, var(--accent-emerald) 30%, transparent)",
    },
    moderate: {
      backgroundColor: "var(--accent-amber-soft)",
      color: "var(--accent-amber-text)",
      borderColor: "color-mix(in srgb, var(--accent-amber) 30%, transparent)",
    },
    weak: {
      backgroundColor: "var(--accent-rose-soft)",
      color: "var(--accent-rose-text)",
      borderColor: "color-mix(in srgb, var(--accent-rose) 30%, transparent)",
    },
  };
  return (
    <span
      style={styles[confidence]}
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize"
    >
      Confidence: {confidence}
    </span>
  );
}

export function StatusBadge({ status }: { status: InsightStatus }) {
  const styles: Record<InsightStatus, React.CSSProperties> = {
    pending: {
      backgroundColor: "var(--bg-muted)",
      color: "var(--text-secondary)",
      borderColor: "var(--border-subtle)",
    },
    accepted: {
      backgroundColor: "var(--accent-emerald-soft)",
      color: "var(--accent-emerald-text)",
      borderColor: "color-mix(in srgb, var(--accent-emerald) 30%, transparent)",
    },
    revised: {
      backgroundColor: "var(--accent-lavender-soft)",
      color: "var(--accent-lavender)",
      borderColor: "color-mix(in srgb, var(--accent-lavender) 30%, transparent)",
    },
    rejected: {
      backgroundColor: "var(--accent-rose-soft)",
      color: "var(--accent-rose-text)",
      borderColor: "color-mix(in srgb, var(--accent-rose) 30%, transparent)",
    },
  };
  return (
    <span
      style={styles[status]}
      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize"
    >
      {status}
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: CourtroomVerdictType }) {
  const labels: Record<CourtroomVerdictType, string> = {
    supported: "Supported",
    revised: "Revised",
    rejected: "Rejected",
    insufficient_evidence: "Insufficient Evidence",
  };
  const styles: Record<CourtroomVerdictType, React.CSSProperties> = {
    supported: {
      backgroundColor: "var(--accent-emerald-soft)",
      color: "var(--accent-emerald-text)",
    },
    revised: {
      backgroundColor: "var(--accent-lavender-soft)",
      color: "var(--accent-lavender)",
    },
    rejected: {
      backgroundColor: "var(--accent-rose-soft)",
      color: "var(--accent-rose-text)",
    },
    insufficient_evidence: {
      backgroundColor: "var(--accent-amber-soft)",
      color: "var(--accent-amber-text)",
    },
  };
  return (
    <span
      style={styles[verdict]}
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
    >
      {labels[verdict]}
    </span>
  );
}

export function AlignmentBadge({ alignment }: { alignment: IntentionAlignment }) {
  const styles: Record<IntentionAlignment, React.CSSProperties> = {
    aligned: {
      backgroundColor: "var(--accent-emerald-soft)",
      color: "var(--accent-emerald-text)",
    },
    partial: {
      backgroundColor: "var(--accent-amber-soft)",
      color: "var(--accent-amber-text)",
    },
    conflicting: {
      backgroundColor: "var(--accent-rose-soft)",
      color: "var(--accent-rose-text)",
    },
    unknown: {
      backgroundColor: "var(--bg-muted)",
      color: "var(--text-secondary)",
    },
  };
  return (
    <span
      style={styles[alignment]}
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize"
    >
      {alignment}
    </span>
  );
}

export function PrivacyBadge({
  isPrivate,
  privacy,
}: {
  isPrivate: boolean;
  privacy?: PrivacyLevel;
}) {
  const level: PrivacyLevel = privacy ?? (isPrivate ? "private" : "public");
  if (level === "sensitive") {
    return (
      <span
        style={{
          backgroundColor: "var(--accent-rose-soft)",
          color: "var(--accent-rose-text)",
        }}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
      >
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        Sensitive
      </span>
    );
  }
  if (level === "private") {
    return (
      <span
        style={{
          backgroundColor: "var(--accent-amber-soft)",
          color: "var(--accent-amber-text)",
        }}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
      >
        <Lock className="h-3 w-3" aria-hidden="true" />
        Private
      </span>
    );
  }
  return (
    <span
      style={{
        backgroundColor: "var(--accent-emerald-soft)",
        color: "var(--accent-emerald-text)",
      }}
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
    >
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      Public
    </span>
  );
}

export function CategoryChip({ category }: { category: string }) {
  const lower = category.toLowerCase();
  let style: React.CSSProperties = {
    backgroundColor: "var(--bg-muted)",
    color: "var(--text-secondary)",
  };
  if (/learn|study|book|sql|ml/.test(lower)) {
    style = { backgroundColor: "var(--accent-emerald-soft)", color: "var(--accent-emerald-text)" };
  } else if (/work|project|career|calendar/.test(lower)) {
    style = { backgroundColor: "var(--accent-slate-soft)", color: "var(--accent-slate)" };
  } else if (/finance|expense|spend|budget/.test(lower)) {
    style = { backgroundColor: "var(--accent-amber-soft)", color: "var(--accent-amber-text)" };
  } else if (/health|well|fitness/.test(lower)) {
    style = { backgroundColor: "var(--accent-rose-soft)", color: "var(--accent-rose-text)" };
  } else if (/goal|growth|reflect|journal|context/.test(lower)) {
    style = { backgroundColor: "var(--accent-lavender-soft)", color: "var(--accent-lavender)" };
  }
  return (
    <span
      style={style}
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium"
    >
      {category}
    </span>
  );
}

export function CitationChip({
  id,
  onClick,
  tone = "neutral",
}: {
  id: string;
  onClick: (id: string) => void;
  tone?: "neutral" | "support" | "contra";
}) {
  const style: React.CSSProperties =
    tone === "support"
      ? {
          backgroundColor: "var(--accent-emerald-soft)",
          color: "var(--accent-emerald-text)",
          borderColor: "color-mix(in srgb, var(--accent-emerald) 25%, transparent)",
        }
      : tone === "contra"
        ? {
            backgroundColor: "var(--accent-rose-soft)",
            color: "var(--accent-rose-text)",
            borderColor: "color-mix(in srgb, var(--accent-rose) 25%, transparent)",
          }
        : {
            backgroundColor: "var(--bg-muted)",
            color: "var(--text-primary)",
            borderColor: "var(--border-subtle)",
          };
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      style={style}
      className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] transition-opacity hover:opacity-80"
      aria-label={`Inspect evidence record ${id}`}
    >
      <FileSearch className="h-3 w-3" aria-hidden="true" />
      {id}
    </button>
  );
}

export function AlertBanner({
  variant,
  title,
  message,
  action,
}: {
  variant: "info" | "success" | "warning" | "error";
  title?: string;
  message: string;
  action?: React.ReactNode;
}) {
  const config = {
    info: {
      style: {
        backgroundColor: "var(--accent-slate-soft)",
        color: "var(--text-primary)",
        borderColor: "color-mix(in srgb, var(--accent-slate) 28%, transparent)",
      },
      icon: <Info className="h-4 w-4 shrink-0" style={{ color: "var(--accent-slate)" }} />,
    },
    success: {
      style: {
        backgroundColor: "var(--accent-emerald-soft)",
        color: "var(--accent-emerald-text)",
        borderColor: "color-mix(in srgb, var(--accent-emerald) 28%, transparent)",
      },
      icon: <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: "var(--accent-emerald)" }} />,
    },
    warning: {
      style: {
        backgroundColor: "var(--accent-amber-soft)",
        color: "var(--accent-amber-text)",
        borderColor: "color-mix(in srgb, var(--accent-amber) 32%, transparent)",
      },
      icon: <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: "var(--accent-amber)" }} />,
    },
    error: {
      style: {
        backgroundColor: "var(--accent-rose-soft)",
        color: "var(--accent-rose-text)",
        borderColor: "color-mix(in srgb, var(--accent-rose) 32%, transparent)",
      },
      icon: <XCircle className="h-4 w-4 shrink-0" style={{ color: "var(--accent-rose)" }} />,
    },
  }[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      style={config.style}
      className="flex flex-col gap-3 rounded-xl border p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{config.icon}</div>
        <div>
          {title && <p className="font-semibold">{title}</p>}
          <p className="leading-relaxed opacity-95">{message}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function LoadingPanel({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="editorial-card flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12 text-center"
    >
      <Loader2
        className="h-6 w-6 animate-spin"
        style={{ color: "var(--accent-emerald)" }}
        aria-hidden="true"
      />
      <p className="font-editorial text-lg" style={{ color: "var(--text-primary)" }}>
        {label}
      </p>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        Running via server-side Gemini API with strict Zod & citation validation.
      </p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-14 text-center"
      style={{
        borderColor: "var(--border-strong)",
        backgroundColor: "var(--bg-canvas-elevated)",
      }}
    >
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{
          backgroundColor: "var(--accent-emerald-soft)",
          color: "var(--accent-emerald-text)",
        }}
      >
        {icon}
      </div>
      <h3 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
        {title}
      </h3>
      <p
        className="mt-1.5 max-w-md text-sm leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
