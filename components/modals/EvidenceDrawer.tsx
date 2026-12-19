"use client";

import { useEffect } from "react";
import { Calendar, CheckCircle2, FileText, Lock, ShieldCheck, X } from "lucide-react";
import type { Evidence } from "@/lib/types";
import { PrivacyBadge } from "@/components/ui/Badges";

export function EvidenceDrawer({
  evidence,
  requestedId,
  onClose,
}: {
  evidence: Evidence | null;
  requestedId: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!requestedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestedId, onClose]);

  if (!requestedId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Evidence citation inspector"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#2d3d64] bg-[#0b1120] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#1f2b48] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
              Evidence Citation
            </p>
            <h2 className="mt-1 font-mono text-sm font-semibold text-slate-100">
              {requestedId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close evidence drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!evidence ? (
          <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            This evidence ID was not found in the active ledger. It may have been deleted or rejected during validation.
          </div>
        ) : (
          <div className="mt-5 space-y-5 overflow-y-auto pr-1 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <PrivacyBadge isPrivate={evidence.isPrivate} />
              <span className="rounded-full border border-[#2d3d64] bg-[#131d36] px-2.5 py-0.5 text-xs text-slate-200">
                {evidence.category}
              </span>
              {evidence.verified ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-300">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Verified
                </span>
              ) : (
                <span className="rounded-full border border-slate-600/40 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-400">
                  Unverified
                </span>
              )}
              {evidence.isSynthetic && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-300">
                  Synthetic Demo Input
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#1f2b48] bg-[#11192e] p-3.5 text-xs">
              <div>
                <p className="flex items-center gap-1 text-slate-400">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Date
                </p>
                <p className="mt-1 font-mono font-medium text-slate-100">
                  {evidence.date ?? "Undated (null)"}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-slate-400">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Source
                </p>
                <p className="mt-1 truncate font-medium text-slate-100" title={evidence.source}>
                  {evidence.source}
                </p>
              </div>
              {typeof evidence.amount === "number" && (
                <div className="col-span-2 border-t border-[#1f2b48] pt-2.5">
                  <p className="text-slate-400">Recorded Numeric Amount</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-300">
                    {evidence.currency ? `${evidence.currency} ` : ""}
                    {evidence.amount.toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Original Source Excerpt
              </h3>
              <blockquote className="mt-2 rounded-xl border border-[#2d3d64] bg-[#0e1527] p-4 text-slate-200 leading-relaxed whitespace-pre-wrap">
                &ldquo;{evidence.excerpt}&rdquo;
              </blockquote>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Factual Observation
              </h3>
              <p className="mt-1.5 text-slate-300 leading-relaxed">
                {evidence.observation}
              </p>
            </div>

            {evidence.contextNote && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  User Context Note
                </h3>
                <p className="mt-1.5 rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-violet-100 leading-relaxed">
                  {evidence.contextNote}
                </p>
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-[#1f2b48] bg-[#11192e]/60 p-3 text-xs text-slate-400">
              {evidence.isPrivate ? (
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
              ) : (
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
              )}
              <span>
                {evidence.isPrivate
                  ? "This record is marked Private and is blocked by the Story Studio Privacy Firewall."
                  : "This record is marked Public, though it is only included in Story Studio if explicitly approved."}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
