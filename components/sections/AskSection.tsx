"use client";

import { useState } from "react";
import { HelpCircle, Loader2, MessageSquareText, Send, Wrench } from "lucide-react";
import type { ChatMessage, Evidence } from "@/lib/types";
import { AlertBanner, CitationChip, EmptyState } from "@/components/ui/Badges";

const STARTER_PROMPTS = [
  "What changed most this year based on documented records?",
  "Which habits appeared consistently across multiple months?",
  "What goals remained unresolved or conflicted with actual evidence?",
  "What evidence contradicts your conclusions?",
  "What should I prioritize next year?",
];

export function AskSection({
  evidence,
  messages,
  isAsking,
  error,
  onAsk,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  messages: ChatMessage[];
  isAsking: boolean;
  error: string | null;
  onAsk: (question: string) => Promise<void>;
  onInspectEvidence: (id: string) => void;
}) {
  const [question, setQuestion] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isAsking || evidence.length === 0) return;
    const q = question.trim();
    setQuestion("");
    await onAsk(q);
  };

  return (
    <div className="animate-fade-up flex flex-col space-y-5">
      <div>
        <h1
          className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
          style={{ color: "var(--text-primary)" }}
        >
          Ask ANVAY
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Ask arbitrary questions about your year. Answers run deterministic TypeScript ledger tools via Gemini function calling and cite real evidence IDs.
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Ask ANVAY Error" message={error} />}

      {evidence.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-6 w-6" aria-hidden="true" />}
          title="Import evidence to start a conversation"
          description="Once your ledger has records, Ask ANVAY answers questions using real citations and exact calculations."
        />
      ) : (
        <>
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onAsk(prompt)}
                  disabled={isAsking}
                  className="editorial-card rounded-full px-4 py-2 text-xs font-medium transition-colors hover:opacity-80 disabled:opacity-50"
                  style={{ color: "var(--text-primary)" }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <div
            className="editorial-card min-h-[340px] max-h-[58vh] space-y-4 overflow-y-auto rounded-2xl p-5"
            aria-live="polite"
            aria-label="Conversation history"
          >
            {messages.length === 0 && (
              <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                <MessageSquareText
                  className="mb-2 h-8 w-8"
                  style={{ color: "var(--accent-emerald)" }}
                  aria-hidden="true"
                />
                <p className="font-editorial text-xl" style={{ color: "var(--text-primary)" }}>
                  What would you like to reconsider?
                </p>
                <p className="mt-1 max-w-md text-xs" style={{ color: "var(--text-muted)" }}>
                  When evidence is insufficient, ANVAY states what is missing and asks a targeted follow-up question instead of guessing.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <article
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className="max-w-[88%] rounded-2xl border px-4 py-3 text-sm leading-relaxed space-y-2.5"
                  style={
                    msg.role === "user"
                      ? {
                          backgroundColor: "var(--accent-emerald)",
                          color: "#ffffff",
                          borderColor: "var(--accent-emerald)",
                        }
                      : {
                          backgroundColor: "var(--bg-canvas-elevated)",
                          color: "var(--text-primary)",
                          borderColor: "var(--border-subtle)",
                        }
                  }
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.toolTraces && msg.toolTraces.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.toolTraces.map((trace, i) => (
                        <span
                          key={`${trace.name}-${i}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px]"
                          style={{
                            backgroundColor: "var(--accent-slate-soft)",
                            color: "var(--accent-slate)",
                          }}
                        >
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                          {trace.name} · {trace.summary}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.citedEvidenceIds && msg.citedEvidenceIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.citedEvidenceIds.map((id) => (
                        <CitationChip
                          key={id}
                          id={id}
                          tone="support"
                          onClick={onInspectEvidence}
                        />
                      ))}
                    </div>
                  )}
                  {msg.uncertaintyNote && (
                    <p
                      className="rounded-lg px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--accent-amber-soft)",
                        color: "var(--accent-amber-text)",
                      }}
                    >
                      <strong>Uncertainty:</strong> {msg.uncertaintyNote}
                    </p>
                  )}
                  {msg.followUpQuestion && (
                    <div
                      className="flex items-start gap-2 rounded-lg px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--accent-emerald-soft)",
                        color: "var(--accent-emerald-text)",
                      }}
                    >
                      <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <button
                        type="button"
                        onClick={() => setQuestion(msg.followUpQuestion ?? "")}
                        className="text-left underline"
                      >
                        {msg.followUpQuestion}
                      </button>
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                  {msg.role === "user" ? "You" : "ANVAY"} ·{" "}
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              </article>
            ))}

            {isAsking && (
              <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: "var(--accent-emerald)" }} />
                Running deterministic ledger tools and synthesizing response…
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isAsking}
              placeholder="Ask about patterns, totals, contradictions, or priorities…"
              aria-label="Ask ANVAY a question"
              className="flex-1 rounded-full border px-5 py-3 text-sm"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="submit"
              disabled={!question.trim() || isAsking}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-sm font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask
            </button>
          </form>
        </>
      )}
    </div>
  );
}
