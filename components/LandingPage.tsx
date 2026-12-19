"use client";

import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Database,
  EyeOff,
  Fingerprint,
  Gavel,
  GitBranch,
  Lock,
  Moon,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { NavSection } from "@/lib/types";

interface PreviewState {
  mode: "original" | "context" | "counter" | "alternative";
  version: string;
  badge: string;
  claim: string;
  note: string;
  confidence: string;
  confidenceTone: "amber" | "emerald";
}

const COURTROOM_PREVIEW_STATES: Record<PreviewState["mode"], PreviewState> = {
  original: {
    mode: "original",
    version: "v1.0",
    badge: "Initial AI Claim",
    claim: "Your dining spending consistently broke your budget goal all year.",
    note: "Based on the May expense row ($410) vs. January goal (<$250/mo).",
    confidence: "Confidence: Moderate",
    confidenceTone: "amber",
  },
  context: {
    mode: "context",
    version: "v1.1",
    badge: "Revised · Context Added",
    claim: "May dining spend spiked above target, coinciding with a one-time family dinner; post-reset months stayed within budget.",
    note: "What changed: separated an isolated celebration expense from September–October trends.",
    confidence: "Confidence: Moderate (Nuanced)",
    confidenceTone: "emerald",
  },
  counter: {
    mode: "counter",
    version: "v1.1",
    badge: "Revised · Counter-Evidence",
    claim: "Budget alignment was mixed rather than uniformly missed: Jan, Sep, and Oct stayed under $250/month.",
    note: "What changed: incorporated contradictory expense entries showing adherence in 3 documented months.",
    confidence: "Confidence: Strong (Scoped)",
    confidenceTone: "emerald",
  },
  alternative: {
    mode: "alternative",
    version: "v1.1",
    badge: "Alternative Interpretation",
    claim: "Higher spring delivery spend correlated with late-night project sprints rather than a standalone spending habit.",
    note: "Epistemic note: correlation observed across Apr–May logs; not proof of sole causation.",
    confidence: "Confidence: Weak (Hypothesis)",
    confidenceTone: "amber",
  },
};

const FEATURES: Array<{
  nav: NavSection;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  accentBg: string;
  accentText: string;
}> = [
  {
    nav: "vault",
    icon: Database,
    title: "Intelligent Evidence Vault",
    desc: "Import CSV, JSON, ICS calendars, journals, PDFs, images, audio, and manual memories with deduplication and 3-tier privacy.",
    accentBg: "var(--accent-emerald-soft)",
    accentText: "var(--accent-emerald-text)",
  },
  {
    nav: "courtroom",
    icon: Gavel,
    title: "AI Courtroom",
    desc: "Cross-examine any AI conclusion across 5 challenge modes. Gemini genuinely re-evaluates and preserves side-by-side revision history.",
    accentBg: "var(--accent-amber-soft)",
    accentText: "var(--accent-amber-text)",
  },
  {
    nav: "fingerprint",
    icon: Fingerprint,
    title: "Life Fingerprint",
    desc: "6-dimension evidence density radar, interactive year heatmap, and donut chart with accessible tables — zero fabricated mood scores.",
    accentBg: "var(--accent-slate-soft)",
    accentText: "var(--accent-slate)",
  },
  {
    nav: "butterfly",
    icon: GitBranch,
    title: "Turning Points & Butterfly Effect",
    desc: "Trace ripple relationships across your year while strictly separating correlation, plausible influence, and documented causation.",
    accentBg: "var(--accent-lavender-soft)",
    accentText: "var(--accent-lavender)",
  },
  {
    nav: "blind-spots",
    icon: EyeOff,
    title: "Blind Spot Detector",
    desc: "Highlights missing months, low-evidence categories, and contradictions — never treating missing data as proof nothing happened.",
    accentBg: "var(--accent-rose-soft)",
    accentText: "var(--accent-rose-text)",
  },
  {
    nav: "story",
    icon: BookOpen,
    title: "Story Studio (Life Wrapped)",
    desc: "Animated 8-slide narrative presentation built ONLY from approved public evidence via a server-side Privacy Firewall.",
    accentBg: "var(--accent-emerald-soft)",
    accentText: "var(--accent-emerald-text)",
  },
];

export function LandingPage({
  theme,
  hasExistingData,
  evidenceCount,
  onToggleTheme,
  onEnterWorkspace,
  onLoadDemo,
}: {
  theme: "light" | "dark";
  hasExistingData: boolean;
  evidenceCount: number;
  onToggleTheme: () => void;
  onEnterWorkspace: (section?: NavSection) => void;
  onLoadDemo: () => void;
}) {
  const [previewMode, setPreviewMode] = useState<PreviewState["mode"]>("original");
  const activePreview = COURTROOM_PREVIEW_STATES[previewMode];

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#1b523d] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top Editorial Navigation */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-canvas) 88%, transparent)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <span
              className="font-editorial text-xl font-semibold tracking-wide"
              style={{ color: "var(--text-primary)" }}
            >
              ANVAY
            </span>
          </div>

          <nav aria-label="Landing page sections" className="hidden items-center gap-6 text-xs font-medium md:flex" style={{ color: "var(--text-secondary)" }}>
            <a href="#how-it-works" className="hover:underline">How It Works</a>
            <a href="#courtroom-preview" className="hover:underline">AI Courtroom</a>
            <a href="#features" className="hover:underline">Features</a>
            <a href="#privacy" className="hover:underline">Privacy Firewall</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="rounded-full border p-2 transition-opacity hover:opacity-80"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
                color: "var(--text-primary)",
              }}
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace("overview")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              {hasExistingData ? `Open Workspace (${evidenceCount})` : "Open Workspace"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="landing-main" className="flex-1">
        {/* Hero Band */}
        <section
          className="border-b px-4 py-14 sm:px-8 sm:py-20"
          style={{
            borderColor: "var(--border-subtle)",
            background:
              "radial-gradient(circle at 80% 20%, rgba(217, 155, 78, 0.14), transparent 42%), radial-gradient(circle at 18% 85%, rgba(31, 92, 69, 0.10), transparent 45%), var(--bg-canvas)",
          }}
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <p
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--accent-emerald-soft)",
                  color: "var(--accent-emerald-text)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Powered by Google Gemini · Evidence-Grounded Reflection
              </p>

              <h1
                className="font-editorial text-5xl font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl"
                style={{ color: "var(--text-primary)" }}
              >
                ANVAY
                <span
                  className="mt-1 block italic font-normal"
                  style={{ color: "var(--accent-emerald)" }}
                >
                  Your Year, Reconsidered.
                </span>
              </h1>

              <p
                className="max-w-xl text-base leading-relaxed sm:text-lg"
                style={{ color: "var(--text-secondary)" }}
              >
                Stop letting AI invent feel-good recaps. ANVAY turns your real journals, calendars, CSVs, and logs into verifiable insights you can cross-examine in <strong>AI Courtroom</strong> — protected by a server-side <strong>Privacy Firewall</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace("vault")}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.01]"
                  style={{ backgroundColor: "var(--accent-emerald)" }}
                >
                  Start Your Review
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-3.5 text-sm font-semibold transition-colors hover:opacity-85"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--bg-card)",
                    color: "var(--text-primary)",
                  }}
                >
                  Load Synthetic Demo Dataset
                </button>
              </div>

              <div
                className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" style={{ color: "var(--accent-emerald)" }} />
                  Verified Citations Only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" style={{ color: "var(--accent-emerald)" }} />
                  Zero Fabricated Scores
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" style={{ color: "var(--accent-emerald)" }} />
                  Press <kbd className="rounded border px-1 font-mono text-[10px]" style={{ borderColor: "var(--border-strong)" }}>Ctrl+K</kbd> anytime
                </span>
              </div>
            </div>

            {/* Interactive Product Snapshot Card */}
            <div className="lg:col-span-5">
              <div
                className="rounded-3xl p-6 sm:p-7 text-[#f8f5ec] shadow-xl space-y-5"
                style={{
                  background:
                    "linear-gradient(145deg, #10241d 0%, #1d4032 62%, #5c4429 100%)",
                }}
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-emerald-200">
                  <span>Illustrative Snapshot</span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">
                    Live Gemini Ready
                  </span>
                </div>
                <p className="font-editorial text-2xl italic leading-snug sm:text-3xl">
                  &ldquo;Reflection becomes honest the moment every claim has to cite its evidence.&rdquo;
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="font-editorial text-2xl font-semibold">3-Tier</p>
                    <p className="text-emerald-100/80">Public / Private / Sensitive</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="font-editorial text-2xl font-semibold">5 Modes</p>
                    <p className="text-emerald-100/80">AI Courtroom Challenges</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="font-editorial text-2xl font-semibold">4 Tools</p>
                    <p className="text-emerald-100/80">Deterministic Function Calls</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="font-editorial text-2xl font-semibold">WCAG</p>
                    <p className="text-emerald-100/80">axe-core Verified 2.2 AA</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive AI Courtroom Live Preview */}
        <section
          id="courtroom-preview"
          className="border-b px-4 py-14 sm:px-8"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas-elevated)" }}
        >
          <div className="mx-auto max-w-5xl space-y-6">
            <div className="text-center space-y-2">
              <p
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest"
                style={{ color: "var(--accent-emerald-text)" }}
              >
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                Signature Innovation · Interactive Example
              </p>
              <h2
                className="font-editorial text-3xl font-semibold sm:text-4xl"
                style={{ color: "var(--text-primary)" }}
              >
                Try the AI Courtroom right here
              </h2>
              <p className="mx-auto max-w-xl text-sm" style={{ color: "var(--text-secondary)" }}>
                Illustrative preview only — click a challenge mode below to see how ANVAY revises claims instead of defending its first guess. Inside the app, Gemini genuinely re-evaluates your real evidence.
              </p>
            </div>

            <div className="editorial-card rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-md px-2.5 py-1 font-mono text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--accent-amber-soft)",
                      color: "var(--accent-amber-text)",
                    }}
                  >
                    Claim {activePreview.version}
                  </span>
                  <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                    {activePreview.badge}
                  </span>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      activePreview.confidenceTone === "emerald"
                        ? "var(--accent-emerald-soft)"
                        : "var(--accent-amber-soft)",
                    color:
                      activePreview.confidenceTone === "emerald"
                        ? "var(--accent-emerald-text)"
                        : "var(--accent-amber-text)",
                  }}
                >
                  {activePreview.confidence}
                </span>
              </div>

              <p
                key={activePreview.mode}
                className="animate-fade-up font-editorial text-2xl font-medium leading-snug sm:text-3xl"
                style={{ color: "var(--text-primary)" }}
              >
                &ldquo;{activePreview.claim}&rdquo;
              </p>

              <p
                className="rounded-xl px-4 py-3 text-sm"
                style={{
                  backgroundColor: "var(--bg-canvas-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                {activePreview.note}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {(
                  [
                    ["original", "Original Claim"],
                    ["context", "Add Context"],
                    ["counter", "Add Counter-Evidence"],
                    ["alternative", "Request Alternative"],
                  ] as Array<[PreviewState["mode"], string]>
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPreviewMode(m)}
                    className="rounded-full border px-4 py-2 text-xs font-semibold transition-colors"
                    style={
                      previewMode === m
                        ? {
                            backgroundColor: "var(--accent-emerald)",
                            color: "#fff",
                            borderColor: "var(--accent-emerald)",
                          }
                        : {
                            backgroundColor: "var(--bg-card)",
                            color: "var(--text-primary)",
                            borderColor: "var(--border-subtle)",
                          }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--accent-emerald-text)" }}>
                Workflow
              </p>
              <h2 className="font-editorial text-3xl font-semibold sm:text-4xl" style={{ color: "var(--text-primary)" }}>
                Four honest steps from raw logs to clarity
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { num: "01", title: "Import Evidence", desc: "Upload CSV, JSON, ICS calendars, journals, PDFs, images, or audio. Records default to Private." },
                { num: "02", title: "Grounded Analysis", desc: "Gemini extracts insights, turning points, blind spots, and citations validated against your ledger." },
                { num: "03", title: "Cross-Examine", desc: "Challenge claims in AI Courtroom to separate correlation, context, and documented causation." },
                { num: "04", title: "Plan & Share Safely", desc: "Build a Q1–Q4 roadmap and generate a public Life Wrapped story via the server-side Privacy Firewall." },
              ].map((step) => (
                <div key={step.num} className="editorial-card rounded-2xl p-5 space-y-2">
                  <span className="font-mono text-xs font-bold" style={{ color: "var(--accent-emerald-text)" }}>
                    {step.num}
                  </span>
                  <h3 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
                    {step.title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Showcase Grid */}
        <section id="features" className="px-4 py-12 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--accent-emerald-text)" }}>
                Platform Modules
              </p>
              <h2 className="font-editorial text-3xl font-semibold sm:text-4xl" style={{ color: "var(--text-primary)" }}>
                Ten cohesive screens. Every button real.
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ nav, icon: Icon, title, desc, accentBg, accentText }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => onEnterWorkspace(nav)}
                  className="editorial-card flex flex-col items-start rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5 space-y-3"
                >
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: accentBg, color: accentText }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-editorial text-xl font-medium" style={{ color: "var(--text-primary)" }}>
                    {title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {desc}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold" style={{ color: accentText }}>
                    Open module <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Generic AI vs ANVAY Comparison Table */}
        <section className="px-4 py-12 sm:px-8">
          <div className="mx-auto max-w-4xl space-y-6">
            <h2 className="font-editorial text-center text-3xl font-semibold sm:text-4xl" style={{ color: "var(--text-primary)" }}>
              Why ANVAY beats generic AI recaps
            </h2>
            <div className="editorial-card overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase tracking-wider" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas-elevated)", color: "var(--text-muted)" }}>
                    <th className="px-5 py-3.5 font-semibold">Capability</th>
                    <th className="px-4 py-3.5 font-semibold">Generic AI Recap</th>
                    <th className="px-4 py-3.5 font-semibold" style={{ color: "var(--accent-emerald-text)" }}>ANVAY</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                  {[
                    ["Citations verified against real IDs", false, true],
                    ["Discloses missing months & uncertainty", false, true],
                    ["Lets you cross-examine & revise AI claims", false, true],
                    ["Avoids fake mood / productivity scores", false, true],
                    ["Deterministic math via tool calling", false, true],
                    ["Server-side Privacy Firewall before sharing", false, true],
                  ].map(([label, generic, anvay]) => (
                    <tr key={String(label)}>
                      <td className="px-5 py-3.5 font-medium" style={{ color: "var(--text-primary)" }}>
                        {label}
                      </td>
                      <td className="px-4 py-3.5" style={{ color: "var(--accent-rose-text)" }}>
                        {generic ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" aria-label="Not supported" />}
                      </td>
                      <td className="px-4 py-3.5" style={{ color: "var(--accent-emerald-text)" }}>
                        {anvay ? <Check className="h-4 w-4 font-bold" aria-label="Supported" /> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Privacy Firewall Band */}
        <section
          id="privacy"
          className="px-4 py-14 sm:px-8 text-[#f8f5ec]"
          style={{ backgroundColor: "var(--bg-sidebar)" }}
        >
          <div className="mx-auto max-w-6xl grid gap-8 lg:grid-cols-12 items-center">
            <div className="space-y-4 lg:col-span-6">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Privacy-First Architecture
              </p>
              <h2 className="font-editorial text-3xl font-semibold sm:text-4xl">
                Private stays private — enforced on the server.
              </h2>
              <p className="text-sm leading-relaxed text-[#c8d6cf]">
                Every imported record defaults to Private. Story Studio strips both <strong>Private</strong> and <strong>Sensitive</strong> records — plus any insights or plans derived from them — <em>before</em> constructing the Gemini prompt.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-6 text-xs">
              <div className="rounded-2xl bg-white/10 p-4 space-y-1.5">
                <ShieldCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                <p className="font-semibold text-white">Public</p>
                <p className="text-[#c8d6cf]">Eligible for Story Studio only after explicit opt-in approval.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 space-y-1.5">
                <Lock className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <p className="font-semibold text-white">Private</p>
                <p className="text-[#c8d6cf]">Default on import. Blocked from public stories & derived exports.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 space-y-1.5">
                <ShieldAlert className="h-5 w-5 text-rose-300" aria-hidden="true" />
                <p className="font-semibold text-white">Sensitive</p>
                <p className="text-[#c8d6cf]">Excluded even from private AI analysis without separate consent.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="px-4 py-14 sm:px-8 text-center">
          <div className="mx-auto max-w-2xl space-y-4">
            <h2 className="font-editorial text-3xl font-semibold sm:text-4xl" style={{ color: "var(--text-primary)" }}>
              Ready to reconsider your year?
            </h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Load the clearly labelled 12-month synthetic demo dataset or bring your own CSVs, calendars, and journals.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onLoadDemo}
                className="rounded-full px-6 py-3 text-sm font-semibold text-white"
                style={{ backgroundColor: "var(--accent-emerald)" }}
              >
                Explore Demo Dataset
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace("vault")}
                className="rounded-full border px-6 py-3 text-sm font-semibold"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--text-primary)",
                }}
              >
                Import My Records
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="border-t px-4 py-6 text-center text-xs sm:px-8"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
      >
        ANVAY — Your Year, Reconsidered · Local-first IndexedDB storage · Official @google/genai SDK
      </footer>
    </div>
  );
}
