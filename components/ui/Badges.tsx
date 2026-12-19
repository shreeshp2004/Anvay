"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  CourtroomVerdictType,
  InsightConfidence,
  InsightStatus,
  IntentionAlignment,
} from "@/lib/types";

export function ConfidenceBadge({ confidence }: { confidence: InsightConfidence }) {
  const styles: Record<InsightConfidence, string> = {
    strong: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    moderate: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    weak: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles[confidence]}`}
    >
      {confidence} confidence
    </span>
  );
}

export function StatusBadge({ status }: { status: InsightStatus }) {
  const styles: Record<InsightStatus, string> = {
    pending: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    accepted: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    revised: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status]}`}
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
  const styles: Record<CourtroomVerdictType, string> = {
    supported: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    revised: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    insufficient_evidence: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[verdict]}`}
    >
      {labels[verdict]}
    </span>
  );
}

export function AlignmentBadge({ alignment }: { alignment: IntentionAlignment }) {
  const styles: Record<IntentionAlignment, string> = {
    aligned: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    partial: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    conflicting: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    unknown: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles[alignment]}`}
    >
      {alignment}
    </span>
  );
}

export function PrivacyBadge({ isPrivate }: { isPrivate: boolean }) {
  return isPrivate ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
      <Lock className="h-3 w-3" aria-hidden="true" />
      Private
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      Public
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
  const styles =
    tone === "support"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
      : tone === "contra"
        ? "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
        : "border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20";
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors ${styles}`}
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
      classes: "border-sky-500/30 bg-sky-500/10 text-sky-100",
      icon: <Info className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />,
    },
    success: {
      classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
      icon: (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-emerald-400"
          aria-hidden="true"
        />
      ),
    },
    warning: {
      classes: "border-amber-500/30 bg-amber-500/10 text-amber-100",
      icon: (
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-amber-400"
          aria-hidden="true"
        />
      ),
    },
    error: {
      classes: "border-rose-500/30 bg-rose-500/10 text-rose-100",
      icon: (
        <XCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
      ),
    },
  }[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex flex-col gap-3 rounded-xl border p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between ${config.classes}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{config.icon}</div>
        <div>
          {title && <p className="font-semibold">{title}</p>}
          <p className="text-slate-200/90 leading-relaxed">{message}</p>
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
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#1f2b48] bg-[#11192e]/80 px-6 py-12 text-center"
    >
      <Loader2
        className="h-7 w-7 animate-spin text-violet-400"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-slate-200">{label}</p>
      <p className="text-xs text-slate-400">
        Calls run securely via server-side Gemini API with Zod validation.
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#2d3d64] bg-[#0e1629]/70 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
