"use client";

import { useState } from "react";
import {
  HelpCircle,
  Loader2,
  MessageSquareText,
  Send,
  Wrench,
} from "lucide-react";
import type { ChatMessage, Evidence } from "@/lib/types";
import { AlertBanner, CitationChip, EmptyState } from "@/components/ui/Badges";

const STARTER_PROMPTS = [
  "Which months have no evidence recorded, and what is my category breakdown?",
  "Compare my dining/delivery spending across the year using exact numbers.",
  "Did my documented work hours or late-night commits match my April balance reflection?",
  "What was my exact sleep quality score in August?",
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
    <div className="flex h-full flex-col space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50">
          Ask ANVAY
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Evidence-grounded Q&A powered by Gemini function calling over deterministic TypeScript ledger tools (monthly totals, category counts, date ranges, evidence lookup).
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Ask ANVAY Error" message={error} />}

      {evidence.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-6 w-6" aria-hidden="true" />}
          title="Add evidence before asking questions"
          description="Ingest files or load the synthetic demo dataset so Ask ANVAY can ground answers in real records and deterministic tool calculations."
        />
      ) : (
        <>
          {/* Starter chips */}
          {messages.length === 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onAsk(prompt)}
                  disabled={isAsking}
                  className="rounded-xl border border-[#243252] bg-[#11192e] p-3 text-left text-xs text-slate-300 transition-colors hover:border-violet-500/40 hover:bg-[#17213a] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Conversation log */}
          <div
            className="flex-1 space-y-4 rounded-2xl border border-[#1f2b48] bg-[#0c1324] p-4 sm:p-5 min-h-[340px] max-h-[58vh] overflow-y-auto"
            aria-live="polite"
            aria-label="Conversation history"
          >
            {messages.length === 0 && (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center text-sm text-slate-400">
                <MessageSquareText className="mb-2 h-8 w-8 text-violet-400/70" aria-hidden="true" />
                <p>Ask anything about your year.</p>
                <p className="mt-1 text-xs text-slate-500">
                  If the evidence ledger cannot answer it, ANVAY will disclose uncertainty and ask a targeted follow-up question instead of guessing.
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
                  className={`max-w-[90%] rounded-2xl border px-4 py-3 text-sm leading-relaxed space-y-3 ${
                    msg.role === "user"
                      ? "border-violet-500/40 bg-violet-600/20 text-violet-50"
                      : "border-[#243252] bg-[#11192e] text-slate-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {msg.toolTraces && msg.toolTraces.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.toolTraces.map((trace, i) => (
                        <span
                          key={`${trace.name}-${i}`}
                          className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300"
                          title={trace.summary}
                        >
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                          {trace.name} · {trace.summary}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.citedEvidenceIds && msg.citedEvidenceIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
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
                    <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <strong>Uncertainty note:</strong> {msg.uncertaintyNote}
                    </p>
                  )}

                  {msg.followUpQuestion && (
                    <div className="flex items-start gap-2 rounded-lg border border-violet-500/25 bg-violet-500/10 px-3 py-2 text-xs text-violet-100">
                      <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Follow-up to fill the gap:</p>
                        <button
                          type="button"
                          onClick={() => setQuestion(msg.followUpQuestion ?? "")}
                          className="mt-0.5 text-left underline decoration-violet-400/60 hover:text-white"
                        >
                          {msg.followUpQuestion}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 font-mono text-[10px] text-slate-500">
                  {msg.role === "user" ? "You" : "ANVAY"} ·{" "}
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              </article>
            ))}

            {isAsking && (
              <div className="flex items-center gap-2 rounded-xl border border-[#243252] bg-[#11192e] px-4 py-3 text-xs text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-violet-400" aria-hidden="true" />
                Running deterministic ledger tools and synthesizing grounded answer…
              </div>
            )}
          </div>

          {/* Input composer */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isAsking}
              placeholder="Ask about patterns, totals, missing months, or contradictions…"
              aria-label="Ask ANVAY a question"
              className="flex-1 rounded-xl border border-[#2d3d64] bg-[#11192e] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={!question.trim() || isAsking}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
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
