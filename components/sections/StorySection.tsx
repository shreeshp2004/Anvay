"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  Eye,
  EyeOff,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  applyPrivacyFirewall,
  formatStoryAsMarkdown,
} from "@/lib/evidence-utils";
import type {
  ActionPlanItem,
  Evidence,
  Insight,
  PublicStory,
} from "@/lib/types";
import {
  AlertBanner,
  CitationChip,
  EmptyState,
  LoadingPanel,
} from "@/components/ui/Badges";

export function StorySection({
  evidence,
  insights,
  plans,
  story,
  isGenerating,
  error,
  onGenerateStory,
  onToggleSectionExcluded,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  insights: Insight[];
  plans: ActionPlanItem[];
  story: PublicStory | null;
  isGenerating: boolean;
  error: string | null;
  onGenerateStory: (params: {
    approvedEvidenceIds: string[];
    tone: "editorial" | "concise" | "reflective";
  }) => Promise<void>;
  onToggleSectionExcluded: (sectionId: string) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const publicCandidates = useMemo(
    () => evidence.filter((e) => !e.isPrivate),
    [evidence]
  );

  // User must explicitly approve public records for export
  const [approvedIds, setApprovedIds] = useState<string[]>(() =>
    publicCandidates.map((e) => e.id)
  );
  const [tone, setTone] = useState<"editorial" | "concise" | "reflective">(
    "editorial"
  );

  const effectiveApprovedIds = useMemo(() => {
    const publicIdSet = new Set(publicCandidates.map((e) => e.id));
    return approvedIds.filter((id) => publicIdSet.has(id));
  }, [approvedIds, publicCandidates]);

  const previewFirewall = useMemo(
    () =>
      applyPrivacyFirewall({
        evidence,
        approvedEvidenceIds: effectiveApprovedIds,
        insights,
        plans,
      }),
    [evidence, effectiveApprovedIds, insights, plans]
  );

  const toggleApproval = (id: string) => {
    setApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const approveAllPublic = () => setApprovedIds(publicCandidates.map((e) => e.id));
  const clearApprovals = () => setApprovedIds([]);

  const downloadStoryText = () => {
    if (!story) return;
    const text = formatStoryAsMarkdown(story);
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anvay-year-in-review-${story.yearLabel}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Privacy Firewall & Controls (hidden during Print-to-PDF) */}
      <div className="no-print space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">
              Story Studio & Privacy Firewall
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Generate a public year-in-review narrative using <strong>only</strong> explicitly approved public evidence. Private records, insights derived from private evidence, and private chat history are blocked server-side before calling Gemini.
            </p>
          </div>
          {story && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadStoryText}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2d3d64] bg-[#11192e] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#1a2542]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Text (.md)
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print to PDF
              </button>
            </div>
          )}
        </div>

        {/* Firewall Preview Meter */}
        <section
          aria-label="Privacy Firewall preview"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Approved Public Records
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-100">
              {previewFirewall.report.publicEvidenceSubmitted}
            </p>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-200">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Private Records Blocked
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-100">
              {previewFirewall.report.privateEvidenceBlocked}
            </p>
          </div>
          <div className="rounded-xl border border-[#243252] bg-[#11192e] p-3.5">
            <p className="text-xs font-medium text-slate-300">
              Public-Safe Insights
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {previewFirewall.report.insightsUsed}{" "}
              <span className="text-xs font-normal text-rose-300">
                ({previewFirewall.report.insightsBlocked} blocked)
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[#243252] bg-[#11192e] p-3.5">
            <p className="text-xs font-medium text-slate-300">
              Public-Safe Plans
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {previewFirewall.report.plansUsed}{" "}
              <span className="text-xs font-normal text-rose-300">
                ({previewFirewall.report.plansBlocked} blocked)
              </span>
            </p>
          </div>
        </section>

        {/* Approval Selector */}
        {publicCandidates.length === 0 ? (
          <EmptyState
            icon={<Lock className="h-6 w-6" aria-hidden="true" />}
            title="No public evidence approved yet"
            description="Every record in your Evidence Vault is currently Private (default). Mark non-sensitive records as Public in Evidence Vault to include them in a public story."
          />
        ) : (
          <section className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Approval Preview — Select Public Records to Share
                </h2>
                <p className="text-xs text-slate-400">
                  Only checked public records leave the firewall. Private records are never listed or sent.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={approveAllPublic}
                  className="rounded-lg border border-[#2d3d64] bg-[#0c1324] px-2.5 py-1 text-xs text-slate-200 hover:bg-[#1a2542]"
                >
                  Approve All Public ({publicCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={clearApprovals}
                  className="rounded-lg border border-[#2d3d64] bg-[#0c1324] px-2.5 py-1 text-xs text-slate-300 hover:bg-[#1a2542]"
                >
                  Clear Selection
                </button>
              </div>
            </div>

            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {publicCandidates.map((rec) => {
                const checked = effectiveApprovedIds.includes(rec.id);
                return (
                  <label
                    key={rec.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-2.5 text-xs transition-colors ${
                      checked
                        ? "border-emerald-500/35 bg-emerald-500/10 text-slate-100"
                        : "border-[#1f2b48] bg-[#0c1324] text-slate-400"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleApproval(rec.id)}
                      className="mt-0.5 h-4 w-4 rounded border-[#2d3d64] accent-emerald-500"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[11px] text-emerald-300">
                        {rec.id}
                      </span>{" "}
                      <span className="text-slate-400">
                        · {rec.date ?? "Undated"} · {rec.category}
                      </span>
                      <p className="mt-0.5 truncate text-slate-200">{rec.excerpt}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1f2b48] pt-4">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <label htmlFor="story-tone">Narrative tone:</label>
                <select
                  id="story-tone"
                  value={tone}
                  onChange={(e) =>
                    setTone(
                      e.target.value as "editorial" | "concise" | "reflective"
                    )
                  }
                  className="rounded-lg border border-[#2d3d64] bg-[#0c1324] px-2.5 py-1.5 text-xs text-slate-100"
                >
                  <option value="editorial">Editorial</option>
                  <option value="concise">Concise</option>
                  <option value="reflective">Reflective</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  onGenerateStory({
                    approvedEvidenceIds: effectiveApprovedIds,
                    tone,
                  })
                }
                disabled={effectiveApprovedIds.length === 0 || isGenerating}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isGenerating ? "Generating Safe Story…" : "Generate Privacy-Safe Story"}
              </button>
            </div>
          </section>
        )}

        {error && <AlertBanner variant="error" title="Story Studio Error" message={error} />}
        {isGenerating && (
          <LoadingPanel label="Enforcing server-side Privacy Firewall and composing your public year-in-review story…" />
        )}
      </div>

      {/* Rendered Editorial Story Sheet (printable) */}
      {!isGenerating && story && (
        <article className="print-story-sheet rounded-3xl border border-[#2d3d64] bg-gradient-to-b from-[#131c33] to-[#0b1120] p-7 sm:p-10 shadow-2xl space-y-8">
          <header className="border-b border-[#243252] pb-6 space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
              ANVAY Year in Review · {story.yearLabel}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
              {story.title}
            </h2>
            <p className="text-base text-slate-300">{story.subtitle}</p>
            <p className="pt-2 text-sm text-slate-300 leading-relaxed max-w-3xl">
              {story.openingNote}
            </p>
          </header>

          <div className="space-y-6">
            {story.sections.map((section) => (
              <section
                key={section.id}
                className={`rounded-2xl border p-5 transition-opacity ${
                  section.excluded
                    ? "no-print border-dashed border-slate-700 bg-slate-900/40 opacity-50"
                    : "border-[#243252] bg-[#0e1527]/70"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                      {section.kind}
                    </span>
                    <h3 className="mt-1.5 text-xl font-semibold text-slate-100">
                      {section.heading}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSectionExcluded(section.id)}
                    className="no-print inline-flex items-center gap-1 rounded-lg border border-[#2d3d64] bg-[#11192e] px-2.5 py-1 text-xs text-slate-300 hover:bg-[#1c2948]"
                  >
                    {section.excluded ? (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Restore
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove before export
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-3 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {section.body}
                </p>
                {section.evidenceIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {section.evidenceIds.map((id) => (
                      <CitationChip
                        key={id}
                        id={id}
                        tone="support"
                        onClick={onInspectEvidence}
                      />
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>

          <footer className="border-t border-[#243252] pt-6 space-y-3">
            <h3 className="text-lg font-semibold text-violet-200">
              Looking Ahead
            </h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              {story.closingCommitment}
            </p>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <strong>Server Privacy Firewall Audit:</strong>{" "}
              {story.firewallReport.publicEvidenceSubmitted} public record(s) used ·{" "}
              {story.firewallReport.privateEvidenceBlocked} private record(s) blocked ·{" "}
              {story.firewallReport.insightsBlocked} insight(s) blocked ·{" "}
              {story.firewallReport.plansBlocked} plan(s) blocked.
            </div>
          </footer>
        </article>
      )}

      {!isGenerating && !story && publicCandidates.length > 0 && (
        <div className="no-print">
          <EmptyState
            icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
            title="Ready to compose your public story"
            description="Review the approved public records above and click Generate Privacy-Safe Story to build an exportable year-in-review narrative."
          />
        </div>
      )}
    </div>
  );
}
