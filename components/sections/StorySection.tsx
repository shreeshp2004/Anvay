"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  applyPrivacyFirewall,
  formatStoryAsMarkdown,
  formatStoryAsPlainText,
  getPrivacyLevel,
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
    () => evidence.filter((e) => getPrivacyLevel(e) === "public"),
    [evidence]
  );

  const [approvedIds, setApprovedIds] = useState<string[]>(() =>
    publicCandidates.map((e) => e.id)
  );
  const [tone, setTone] = useState<"editorial" | "concise" | "reflective">("editorial");
  const [slideIndex, setSlideIndex] = useState(0);

  const effectiveApprovedIds = useMemo(() => {
    const pubSet = new Set(publicCandidates.map((e) => e.id));
    return approvedIds.filter((id) => pubSet.has(id));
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

  const slides = useMemo(() => {
    if (!story) return [];
    const list: Array<{
      id: string;
      badge: string;
      heading: string;
      body: string;
      evidenceIds: string[];
      isCover?: boolean;
      excluded?: boolean;
    }> = [
      {
        id: "cover",
        badge: `ANVAY Wrapped ${story.yearLabel}`,
        heading: story.title,
        body: story.yearInOneSentence ?? story.openingNote,
        evidenceIds: [],
        isCover: true,
      },
      ...story.sections.map((s) => ({
        id: s.id,
        badge: s.kind.replace(/_/g, " "),
        heading: s.heading,
        body: s.body,
        evidenceIds: s.evidenceIds,
        excluded: s.excluded,
      })),
    ];
    if (story.letterToFutureSelf) {
      list.push({
        id: "future-letter",
        badge: "Letter to Future Self",
        heading: "A Note for Next Year",
        body: story.letterToFutureSelf,
        evidenceIds: [],
      });
    }
    return list;
  }, [story]);

  const clampedIndex = Math.min(slideIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[clampedIndex];

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header + Export controls */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            Story Studio
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Your year, crafted into a meaningful, privacy-safe presentation.
          </p>
        </div>
        {story && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  formatStoryAsPlainText(story),
                  `anvay-wrapped-${story.yearLabel}.txt`,
                  "text/plain;charset=utf-8"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <Download className="h-3.5 w-3.5" /> .txt
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  formatStoryAsMarkdown(story),
                  `anvay-wrapped-${story.yearLabel}.md`,
                  "text/markdown;charset=utf-8"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <Download className="h-3.5 w-3.5" /> .md
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              <Printer className="h-3.5 w-3.5" /> Export PDF
            </button>
          </div>
        )}
      </div>

      {/* Presentation Slide Deck matching bottom-right mockup */}
      {!isGenerating && story && currentSlide && (
        <section className="space-y-4">
          <div
            key={currentSlide.id}
            className="animate-fade-up relative overflow-hidden rounded-3xl p-8 sm:p-12 min-h-[340px] flex flex-col justify-between shadow-lg"
            style={
              currentSlide.isCover
                ? {
                    background:
                      "linear-gradient(125deg, #10241d 0%, #1c3f32 55%, #7c5b36 100%)",
                    color: "#f8f5ec",
                  }
                : {
                    backgroundColor: "var(--bg-card)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                    opacity: currentSlide.excluded ? 0.45 : 1,
                  }
            }
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
                style={
                  currentSlide.isCover
                    ? { backgroundColor: "rgba(255,255,255,0.16)", color: "#f8f5ec" }
                    : {
                        backgroundColor: "var(--accent-emerald-soft)",
                        color: "var(--accent-emerald-text)",
                      }
                }
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {currentSlide.badge}
              </span>
              {!currentSlide.isCover &&
                currentSlide.id !== "future-letter" && (
                  <button
                    type="button"
                    onClick={() => onToggleSectionExcluded(currentSlide.id)}
                    className="no-print inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {currentSlide.excluded ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Restore
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Exclude
                      </>
                    )}
                  </button>
                )}
            </div>

            <div className="my-6 max-w-3xl space-y-3">
              <h2 className="font-editorial text-3xl font-semibold italic leading-tight sm:text-5xl">
                {currentSlide.heading}
              </h2>
              <p
                className="text-base leading-relaxed whitespace-pre-wrap sm:text-lg"
                style={{
                  color: currentSlide.isCover
                    ? "rgba(248, 245, 236, 0.88)"
                    : "var(--text-secondary)",
                }}
              >
                {currentSlide.body}
              </p>
            </div>

            {currentSlide.evidenceIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {currentSlide.evidenceIds.map((id) => (
                  <CitationChip
                    key={id}
                    id={id}
                    tone="support"
                    onClick={onInspectEvidence}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Slide Navigation < 1 / 8 > + dots */}
          <div className="no-print flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
              disabled={clampedIndex === 0}
              aria-label="Previous slide"
              className="rounded-full border p-2 disabled:opacity-35"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: idx === clampedIndex ? "20px" : "8px",
                    backgroundColor:
                      idx === clampedIndex
                        ? "var(--accent-emerald)"
                        : "var(--border-strong)",
                  }}
                />
              ))}
            </div>
            <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
              {clampedIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setSlideIndex((i) => Math.min(slides.length - 1, i + 1))
              }
              disabled={clampedIndex === slides.length - 1}
              aria-label="Next slide"
              className="rounded-full border p-2 disabled:opacity-35"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* Privacy Firewall Audit + Export Preview */}
      <div className="no-print space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--accent-emerald-soft)", color: "var(--accent-emerald-text)" }}>
            <p className="flex items-center gap-1.5 text-xs font-medium">
              <ShieldCheck className="h-4 w-4" /> Public Approved
            </p>
            <p className="font-editorial mt-1 text-3xl font-semibold">
              {previewFirewall.report.publicEvidenceSubmitted}
            </p>
          </div>
          <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--accent-amber-soft)", color: "var(--accent-amber-text)" }}>
            <p className="flex items-center gap-1.5 text-xs font-medium">
              <Lock className="h-4 w-4" /> Private Blocked
            </p>
            <p className="font-editorial mt-1 text-3xl font-semibold">
              {previewFirewall.report.privateEvidenceBlocked}
            </p>
          </div>
          <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--accent-rose-soft)", color: "var(--accent-rose-text)" }}>
            <p className="flex items-center gap-1.5 text-xs font-medium">
              <ShieldAlert className="h-4 w-4" /> Sensitive Blocked
            </p>
            <p className="font-editorial mt-1 text-3xl font-semibold">
              {previewFirewall.report.sensitiveEvidenceBlocked}
            </p>
          </div>
          <div className="editorial-card rounded-2xl p-4">
            <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Public-Safe Insights
            </p>
            <p className="font-editorial mt-1 text-3xl font-semibold" style={{ color: "var(--text-primary)" }}>
              {previewFirewall.report.insightsUsed}{" "}
              <span className="font-sans text-xs font-normal" style={{ color: "var(--accent-rose-text)" }}>
                ({previewFirewall.report.insightsBlocked} blocked)
              </span>
            </p>
          </div>
        </div>

        {publicCandidates.length === 0 ? (
          <EmptyState
            icon={<Lock className="h-6 w-6" />}
            title="No public evidence available"
            description="All records are currently Private or Sensitive. Mark non-sensitive records as Public in Evidence Vault to build a shareable story."
          />
        ) : (
          <section className="editorial-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-lg font-medium" style={{ color: "var(--text-primary)" }}>
                  Export Preview — Public Records Included
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Private and Sensitive records are strictly stripped before Gemini is called.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setApprovedIds(publicCandidates.map((e) => e.id))}
                  className="rounded-full border px-3 py-1 text-xs"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  Approve All ({publicCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setApprovedIds(
                      publicCandidates
                        .filter((e) => e.category.toLowerCase() !== "finance")
                        .map((e) => e.id)
                    )
                  }
                  className="rounded-full border px-3 py-1 text-xs"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  Exclude Finance
                </button>
                <button
                  type="button"
                  onClick={() => setApprovedIds([])}
                  className="rounded-full border px-3 py-1 text-xs"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {publicCandidates.map((rec) => {
                const checked = effectiveApprovedIds.includes(rec.id);
                return (
                  <label
                    key={rec.id}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-xs"
                    style={{
                      borderColor: checked
                        ? "color-mix(in srgb, var(--accent-emerald) 35%, transparent)"
                        : "var(--border-subtle)",
                      backgroundColor: checked
                        ? "var(--accent-emerald-soft)"
                        : "var(--bg-canvas-elevated)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setApprovedIds((prev) =>
                          prev.includes(rec.id)
                            ? prev.filter((x) => x !== rec.id)
                            : [...prev, rec.id]
                        )
                      }
                      className="h-4 w-4 rounded accent-[#1f5c45]"
                    />
                    <span className="truncate flex-1">{rec.excerpt}</span>
                    <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                      {rec.date ?? "Undated"}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
              <select
                value={tone}
                onChange={(e) =>
                  setTone(e.target.value as "editorial" | "concise" | "reflective")
                }
                aria-label="Story tone"
                className="rounded-xl border px-3 py-1.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-canvas-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <option value="editorial">Editorial tone</option>
                <option value="reflective">Reflective tone</option>
                <option value="concise">Concise tone</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  onGenerateStory({
                    approvedEvidenceIds: effectiveApprovedIds,
                    tone,
                  })
                }
                disabled={effectiveApprovedIds.length === 0 || isGenerating}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: "var(--accent-emerald)" }}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isGenerating ? "Generating Slides…" : "Generate Privacy-Safe Story"}
              </button>
            </div>
          </section>
        )}

        {error && <AlertBanner variant="error" title="Story Studio Error" message={error} />}
        {isGenerating && <LoadingPanel label="Enforcing Privacy Firewall and crafting your Life Wrapped slides…" />}
      </div>

      {/* Full printable sheet for Print-to-PDF */}
      {!isGenerating && story && (
        <article className="print-story-sheet hidden print:block space-y-6">
          <h1 className="font-editorial text-4xl font-bold">{story.title}</h1>
          <p className="text-lg italic">{story.yearInOneSentence ?? story.subtitle}</p>
          {story.sections
            .filter((s) => !s.excluded)
            .map((s) => (
              <section key={s.id} className="space-y-1 border-t pt-4">
                <h2 className="font-editorial text-2xl font-semibold">{s.heading}</h2>
                <p className="text-sm leading-relaxed">{s.body}</p>
              </section>
            ))}
          {story.letterToFutureSelf && (
            <section className="space-y-1 border-t pt-4">
              <h2 className="font-editorial text-2xl font-semibold">
                A Letter to My Future Self
              </h2>
              <p className="text-sm leading-relaxed">{story.letterToFutureSelf}</p>
            </section>
          )}
        </article>
      )}
      {!isGenerating && !story && publicCandidates.length > 0 && (
        <div className="no-print">
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="Ready to craft your Life Wrapped"
            description="Review the public evidence preview above and generate an animated, privacy-safe story deck."
          />
        </div>
      )}
    </div>
  );
}
