"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Server, ShieldAlert, Trash2, X } from "lucide-react";

export function ConsentModal({
  open,
  pendingActionLabel,
  sensitiveCount,
  onConfirm,
  onCancel,
  onClearData,
}: {
  open: boolean;
  pendingActionLabel: string | null;
  sensitiveCount: number;
  onConfirm: (includeSensitive: boolean) => void;
  onCancel: () => void;
  onClearData: () => void;
}) {
  const [includeSensitive, setIncludeSensitive] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const container = dialogRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
        return;
      }
      if (e.key === "Tab" && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocused?.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-modal-title"
    >
      <div
        ref={dialogRef}
        className="editorial-card w-full max-w-lg rounded-2xl p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                backgroundColor: "var(--accent-emerald-soft)",
                color: "var(--accent-emerald-text)",
              }}
            >
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="consent-modal-title"
                className="font-editorial text-xl font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                Data Handling Confirmation
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Required before sending personal evidence to Gemini
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 hover:opacity-70"
            style={{ color: "var(--text-muted)" }}
            aria-label="Close consent dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {pendingActionLabel && (
            <p
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--accent-emerald-soft)",
                color: "var(--accent-emerald-text)",
                borderColor: "color-mix(in srgb, var(--accent-emerald) 25%, transparent)",
              }}
            >
              Action: <strong>{pendingActionLabel}</strong>
            </p>
          )}
          <div
            className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
            style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
          >
            <Server className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--accent-emerald)" }} />
            <p>
              Records are sent to ANVAY&apos;s server route and forwarded to Google Gemini using the server-side{" "}
              <code className="rounded px-1 py-0.5 font-mono" style={{ backgroundColor: "var(--bg-muted)" }}>
                GEMINI_API_KEY
              </code>
              . Keys never reach the browser.
            </p>
          </div>
          <div
            className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
            style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--accent-amber)" }} />
            <p>
              Your vault stays in local IndexedDB. Story Studio&apos;s server-side Privacy Firewall always strips <strong>Private</strong> and <strong>Sensitive</strong> records before calling Gemini.
            </p>
          </div>

          {sensitiveCount > 0 && (
            <label
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs"
              style={{
                backgroundColor: "var(--accent-rose-soft)",
                color: "var(--accent-rose-text)",
                borderColor: "color-mix(in srgb, var(--accent-rose) 28%, transparent)",
              }}
            >
              <input
                type="checkbox"
                checked={includeSensitive}
                onChange={(e) => setIncludeSensitive(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-rose-600"
              />
              <span>
                Allow <strong>{sensitiveCount} Sensitive record(s)</strong> to be included in private analysis (leave unchecked to exclude them even from private Gemini calls).
              </span>
            </label>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClearData}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
            style={{
              backgroundColor: "var(--accent-rose-soft)",
              color: "var(--accent-rose-text)",
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Data
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border px-4 py-2 text-xs font-medium hover:opacity-80"
              style={{
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(includeSensitive)}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              I Understand, Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
