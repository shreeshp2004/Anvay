"use client";

import { useEffect, useRef } from "react";
import { Calendar, CheckCircle2, FileText, Lock, ShieldCheck, X } from "lucide-react";
import { getPrivacyLevel } from "@/lib/evidence-utils";
import type { Evidence } from "@/lib/types";
import { CategoryChip, PrivacyBadge } from "@/components/ui/Badges";

export function EvidenceDrawer({
  evidence,
  requestedId,
  onClose,
}: {
  evidence: Evidence | null;
  requestedId: string | null;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!requestedId) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocused?.focus();
    };
  }, [requestedId, onClose]);

  if (!requestedId) return null;

  const level = evidence ? getPrivacyLevel(evidence) : "private";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Evidence citation inspector"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b pb-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--accent-emerald)" }}
            >
              Evidence Citation
            </p>
            <h2
              className="mt-1 font-mono text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              {requestedId}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:opacity-70"
            style={{ color: "var(--text-muted)" }}
            aria-label="Close evidence drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!evidence ? (
          <div
            className="mt-6 rounded-xl p-4 text-sm"
            style={{
              backgroundColor: "var(--accent-rose-soft)",
              color: "var(--accent-rose-text)",
            }}
          >
            This evidence ID was not found in the active ledger. It may have been deleted or rejected during validation.
          </div>
        ) : (
          <div className="mt-5 space-y-5 overflow-y-auto pr-1 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <PrivacyBadge isPrivate={evidence.isPrivate} privacy={level} />
              <CategoryChip category={evidence.category} />
              {evidence.verified && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--accent-slate-soft)",
                    color: "var(--accent-slate)",
                  }}
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Verified
                </span>
              )}
              {evidence.isSynthetic && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--accent-amber-soft)",
                    color: "var(--accent-amber-text)",
                  }}
                >
                  Synthetic Demo
                </span>
              )}
            </div>

            <div
              className="grid grid-cols-2 gap-3 rounded-xl border p-3.5 text-xs"
              style={{
                backgroundColor: "var(--bg-canvas-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div>
                <p className="flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Date
                </p>
                <p className="mt-1 font-mono font-medium" style={{ color: "var(--text-primary)" }}>
                  {evidence.date ?? "Undated (null)"}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Source
                </p>
                <p
                  className="mt-1 truncate font-medium"
                  style={{ color: "var(--text-primary)" }}
                  title={evidence.source}
                >
                  {evidence.source}
                </p>
              </div>
              {typeof evidence.amount === "number" && (
                <div
                  className="col-span-2 border-t pt-2.5"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <p style={{ color: "var(--text-muted)" }}>Recorded Numeric Amount</p>
                  <p
                    className="mt-0.5 font-mono text-sm font-semibold"
                    style={{ color: "var(--accent-emerald-text)" }}
                  >
                    {evidence.currency ? `${evidence.currency} ` : ""}
                    {evidence.amount.toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Original Source Excerpt
              </h3>
              <blockquote
                className="mt-2 rounded-xl border p-4 font-editorial text-base leading-relaxed whitespace-pre-wrap"
                style={{
                  backgroundColor: "var(--bg-canvas-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                &ldquo;{evidence.excerpt}&rdquo;
              </blockquote>
            </div>

            <div>
              <h3
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Factual Observation
              </h3>
              <p className="mt-1.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {evidence.observation}
              </p>
            </div>

            {evidence.contextNote && (
              <div>
                <h3
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  User Context Note
                </h3>
                <p
                  className="mt-1.5 rounded-xl p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: "var(--accent-lavender-soft)",
                    color: "var(--accent-lavender)",
                  }}
                >
                  {evidence.contextNote}
                </p>
              </div>
            )}

            <div
              className="flex items-start gap-2 rounded-xl border p-3 text-xs"
              style={{
                borderColor: "var(--border-subtle)",
                color: "var(--text-muted)",
              }}
            >
              {level !== "public" ? (
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-amber)" }} />
              ) : (
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-emerald)" }} />
              )}
              <span>
                {level === "sensitive"
                  ? "Marked Sensitive — excluded from public stories AND excluded from private Gemini calls unless explicitly approved."
                  : level === "private"
                    ? "Marked Private — excluded from Story Studio exports by the Privacy Firewall."
                    : "Marked Public — eligible for Story Studio only when explicitly checked in Approval Preview."}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
