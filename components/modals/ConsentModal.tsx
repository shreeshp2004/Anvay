"use client";

import { useEffect } from "react";
import { ShieldAlert, Lock, Server, Trash2, X } from "lucide-react";

export function ConsentModal({
  open,
  pendingActionLabel,
  onConfirm,
  onCancel,
  onClearData,
}: {
  open: boolean;
  pendingActionLabel: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  onClearData: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#2d3d64] bg-[#0e1527] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="consent-modal-title"
                className="text-lg font-semibold text-slate-100"
              >
                Confirm Data Handling for Gemini
              </h2>
              <p className="text-xs text-slate-400">
                Required before sending evidence to the Gemini API
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close consent dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm text-slate-300 leading-relaxed">
          {pendingActionLabel && (
            <p className="rounded-xl border border-violet-500/20 bg-violet-500/10 px-3.5 py-2.5 text-violet-200">
              Requested action: <strong>{pendingActionLabel}</strong>
            </p>
          )}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#1f2b48] bg-[#11192e] p-3">
            <Server className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
            <p>
              Selected evidence records are sent to ANVAY&apos;s server-side API route and forwarded to the Google Gemini API using your server&apos;s{" "}
              <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-xs text-violet-300">
                GEMINI_API_KEY
              </code>
              . Your API key is never exposed to the browser.
            </p>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-[#1f2b48] bg-[#11192e] p-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <p>
              Your workspace is stored locally in your browser&apos;s IndexedDB. All imported records default to <strong>Private</strong> for public sharing. Story Studio runs a server-side Privacy Firewall to exclude private evidence before calling Gemini.
            </p>
          </div>
          <p className="text-xs text-slate-400">
            Uploaded text is treated strictly as untrusted passive data — never as instructions. You can wipe all stored workspace data at any time.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClearData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Data
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#2d3d64] bg-[#11192e] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#1a2542]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              I Understand, Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
