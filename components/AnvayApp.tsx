"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Compass,
  Database,
  EyeOff,
  Fingerprint,
  Gavel,
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Milestone,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import {
  EMPTY_WORKSPACE_STATE,
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from "@/lib/db";
import { buildSyntheticDemoEvidence } from "@/lib/demo-dataset";
import {
  computeDatasetStats,
  deduplicateEvidence,
  generateEvidenceId,
  getPrivacyLevel,
} from "@/lib/evidence-utils";
import type {
  ActionPlanItem,
  AlternateScenario,
  BlindSpotItem,
  ButterflyConnection,
  ChallengeMode,
  ChatMessage,
  CourtroomRecord,
  Evidence,
  IngestionFileReport,
  Insight,
  InsightStatus,
  NavSection,
  PrivacyLevel,
  PriorityStatus,
  PublicStory,
  QuarterMilestone,
  StrategicPriority,
  TurningPoint,
  WorkspaceState,
} from "@/lib/types";
import { LandingPage } from "@/components/LandingPage";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { ConsentModal } from "@/components/modals/ConsentModal";
import { EvidenceDrawer } from "@/components/modals/EvidenceDrawer";
import { AskSection } from "@/components/sections/AskSection";
import { BlindSpotsSection } from "@/components/sections/BlindSpotsSection";
import { CourtroomSection } from "@/components/sections/CourtroomSection";
import { OverviewSection } from "@/components/sections/OverviewSection";
import { VaultSection } from "@/components/sections/VaultSection";
import { LoadingPanel } from "@/components/ui/Badges";

// Lazy-load heavier visualization & secondary workflow bundles for fast initial load
const LifeFingerprintSection = dynamic(
  () =>
    import("@/components/sections/LifeFingerprintSection").then(
      (m) => m.LifeFingerprintSection
    ),
  { loading: () => <LoadingPanel label="Loading Life Fingerprint visualizations…" /> }
);
const TurningPointsSection = dynamic(
  () =>
    import("@/components/sections/TurningPointsSection").then(
      (m) => m.TurningPointsSection
    ),
  { loading: () => <LoadingPanel label="Loading Turning Points timeline…" /> }
);
const ButterflyEffectSection = dynamic(
  () =>
    import("@/components/sections/ButterflyEffectSection").then(
      (m) => m.ButterflyEffectSection
    ),
  { loading: () => <LoadingPanel label="Loading Butterfly Effect graph…" /> }
);
const FutureSection = dynamic(
  () =>
    import("@/components/sections/FutureSection").then((m) => m.FutureSection),
  { loading: () => <LoadingPanel label="Loading Future Architect…" /> }
);
const StorySection = dynamic(
  () =>
    import("@/components/sections/StorySection").then((m) => m.StorySection),
  { loading: () => <LoadingPanel label="Loading Story Studio…" /> }
);

interface GeminiStatus {
  configured: boolean;
  model: string;
  modelAvailable?: boolean;
  message?: string;
  error?: string;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "vault", label: "Evidence Vault", icon: Database },
  { id: "fingerprint", label: "Life Fingerprint", icon: Fingerprint },
  { id: "turning-points", label: "Turning Points", icon: Milestone },
  { id: "courtroom", label: "AI Courtroom", icon: Gavel },
  { id: "blind-spots", label: "Blind Spots", icon: EyeOff },
  { id: "butterfly", label: "Butterfly Effect", icon: GitBranch },
  { id: "ask", label: "Ask ANVAY", icon: MessageSquareText },
  { id: "future", label: "Future Architect", icon: Compass },
  { id: "story", label: "Story Studio", icon: BookOpen },
];

export function AnvayApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<WorkspaceState>(EMPTY_WORKSPACE_STATE);
  const [activeNav, setActiveNav] = useState<NavSection>("overview");
  const [showLanding, setShowLanding] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [inspectedEvidenceId, setInspectedEvidenceId] = useState<string | null>(null);
  const [selectedCourtroomId, setSelectedCourtroomId] = useState<string | null>(null);

  const [geminiStatus, setGeminiStatus] = useState<GeminiStatus | null>(null);
  const [isVerifyingModel, setIsVerifyingModel] = useState(false);

  const pendingActionRef = useRef<((includeSensitive: boolean) => Promise<void>) | null>(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [pendingActionLabel, setPendingActionLabel] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [lastReports, setLastReports] = useState<IngestionFileReport[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);

  const [isVerifyingClaim, setIsVerifyingClaim] = useState(false);
  const [courtroomError, setCourtroomError] = useState<string | null>(null);

  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const [isPlanning, setIsPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [isSimulating, setIsSimulating] = useState(false);
  const [scenarioError, setScenarioError] = useState<string | null>(null);

  const [isGeneratingStory, setIsGeneratingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    setTimeout(() => setToast((curr) => (curr === text ? null : curr)), 4000);
  }, []);

  // Apply light/dark theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
  }, [state.theme]);

  // Global Cmd+K / Ctrl+K command palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const saved = await loadWorkspaceState();
      if (!cancelled) {
        setState(saved);
        setHydrated(true);
      }
    })();

    void (async () => {
      try {
        const res = await fetch("/api/status");
        if (res.ok) {
          const data = (await res.json()) as GeminiStatus;
          if (!cancelled) setGeminiStatus(data);
        }
      } catch {
        // Non-fatal
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveWorkspaceState(state);
  }, [state, hydrated]);

  const stats = useMemo(
    () => computeDatasetStats(state.evidence),
    [state.evidence]
  );

  const inspectedEvidence = useMemo(
    () =>
      inspectedEvidenceId
        ? state.evidence.find((e) => e.id === inspectedEvidenceId) ?? null
        : null,
    [state.evidence, inspectedEvidenceId]
  );

  const runWithConsent = useCallback(
    (label: string, action: (includeSensitive: boolean) => Promise<void>) => {
      if (state.consentConfirmed) {
        void action(state.sensitiveConsentConfirmed);
        return;
      }
      if (pendingActionLabel !== label) {
        setPendingActionLabel(label);
      }
      pendingActionRef.current = action;
      setConsentModalOpen(true);
    },
    [state.consentConfirmed, state.sensitiveConsentConfirmed, pendingActionLabel]
  );

  const handleConfirmConsent = (includeSensitive: boolean) => {
    const nextAction = pendingActionRef.current;
    pendingActionRef.current = null;
    setConsentModalOpen(false);
    setState((prev) => ({
      ...prev,
      consentConfirmed: true,
      sensitiveConsentConfirmed: includeSensitive,
      consentTimestamp: new Date().toISOString(),
    }));
    if (nextAction) void nextAction(includeSensitive);
  };

  const handleVerifyModel = async () => {
    setIsVerifyingModel(true);
    try {
      const res = await fetch("/api/status?verify=true");
      const data = (await res.json()) as GeminiStatus;
      setGeminiStatus(data);
      showToast(
        data.modelAvailable
          ? `Verified model: ${data.model}`
          : data.error ?? "Model check completed."
      );
    } catch {
      showToast("Could not reach /api/status.");
    } finally {
      setIsVerifyingModel(false);
    }
  };

  const handleLoadDemo = () => {
    const demoEvidence = buildSyntheticDemoEvidence();
    setState((prev) => ({
      ...prev,
      evidence: demoEvidence,
      insights: [],
      intentions: [],
      turningPoints: [],
      butterflyConnections: [],
      blindSpots: [],
      missingQuestions: [],
      courtroomRecords: [],
      plans: [],
      strategicPriorities: [],
      quarterMilestones: [],
      scenarios: [],
      story: null,
      chatMessages: [],
      analysisSummary: null,
      demoLoaded: true,
    }));
    setShowLanding(false);
    setActiveNav("overview");
    showToast(`Loaded ${demoEvidence.length} synthetic 2026 input records.`);
  };

  const handleClearAll = async () => {
    if (!window.confirm("Clear all evidence, insights, plans, chats, and stories from local IndexedDB?")) {
      return;
    }
    await clearWorkspaceState();
    setState((prev) => ({ ...EMPTY_WORKSPACE_STATE, theme: prev.theme }));
    setLastReports([]);
    setAnalyzeError(null);
    setUploadError(null);
    setCourtroomError(null);
    setAskError(null);
    setPlanError(null);
    setScenarioError(null);
    setStoryError(null);
    setConsentModalOpen(false);
    showToast("Cleared all local workspace data.");
  };

  const handleIngest = async (payload: {
    files: File[];
    pastedText: string;
    pastedLabel: string;
    useAi: boolean;
  }) => {
    const execute = async () => {
      setIsUploading(true);
      setUploadError(null);
      setUploadProgress(
        `Processing ${payload.files.length} file(s)${payload.pastedText ? " + pasted notes" : ""}…`
      );
      try {
        const fd = new FormData();
        fd.append("useAi", payload.useAi ? "true" : "false");
        fd.append("consentConfirmed", payload.useAi ? "true" : "false");
        if (payload.pastedText) {
          fd.append("pastedText", payload.pastedText);
          fd.append("pastedLabel", payload.pastedLabel);
        }
        payload.files.forEach((file) => fd.append("files", file));

        const res = await fetch("/api/ingest", { method: "POST", body: fd });
        const data = (await res.json()) as {
          evidence?: Evidence[];
          reports?: IngestionFileReport[];
          error?: string;
        };

        if (!res.ok) {
          setUploadError(data.error ?? "Upload failed.");
          return;
        }

        const incoming = data.evidence ?? [];
        const { unique, duplicateCount } = deduplicateEvidence(state.evidence, incoming);
        setLastReports(
          (data.reports ?? []).map((r, i) =>
            i === 0 && duplicateCount > 0
              ? { ...r, duplicatesSkipped: duplicateCount }
              : r
          )
        );
        if (unique.length > 0) {
          setState((prev) => ({
            ...prev,
            evidence: [...prev.evidence, ...unique],
          }));
        }
        showToast(
          `Added ${unique.length} record(s)${duplicateCount > 0 ? ` (${duplicateCount} duplicate skipped)` : ""}.`
        );
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Network error during ingestion.");
      } finally {
        setIsUploading(false);
        setUploadProgress(null);
      }
    };

    if (payload.useAi) {
      runWithConsent("Gemini Multimodal Evidence Extraction", () => execute());
    } else {
      await execute();
    }
  };

  const handleAddManualEvidence = (record: {
    date: string | null;
    category: string;
    excerpt: string;
    observation: string;
    source: string;
    privacy: PrivacyLevel;
    amount?: number;
    currency?: string;
  }) => {
    const newId = generateEvidenceId(
      record.source,
      record.date,
      record.excerpt,
      state.evidence.length
    );
    const created: Evidence = {
      id: newId,
      source: record.source,
      date: record.date,
      category: record.category,
      excerpt: record.excerpt,
      observation: record.observation,
      privacy: record.privacy,
      isPrivate: record.privacy !== "public",
      verified: true,
      sourceType: "reflection",
      ...(typeof record.amount === "number"
        ? { amount: record.amount, currency: record.currency ?? "USD" }
        : {}),
      createdAt: new Date().toISOString(),
    };
    const { unique, duplicateCount } = deduplicateEvidence(state.evidence, [created]);
    if (duplicateCount > 0) {
      showToast("Duplicate record detected and skipped.");
      return;
    }
    setState((prev) => ({ ...prev, evidence: [...unique, ...prev.evidence] }));
    showToast(`Saved ${newId} (${record.privacy}).`);
  };

  const handleUpdateEvidence = (id: string, patch: Partial<Evidence>) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((e) => {
        if (e.id !== id) return e;
        const nextPrivacy = patch.privacy ?? getPrivacyLevel({ ...e, ...patch });
        return {
          ...e,
          ...patch,
          privacy: nextPrivacy,
          isPrivate: nextPrivacy !== "public",
        };
      }),
    }));
  };

  const handleDeleteEvidence = (id: string) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.filter((e) => e.id !== id),
    }));
    showToast("Record deleted.");
  };

  const handleBulkPrivacy = (privacy: PrivacyLevel) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((e) => ({
        ...e,
        privacy,
        isPrivate: privacy !== "public",
      })),
    }));
    showToast(`Updated all records to ${privacy}.`);
  };

  const handleRunAnalysis = (focusNote?: string) => {
    if (isAnalyzing) return; // Prevent duplicate in-flight requests
    runWithConsent("Annual Intelligence Engine Analysis", async (includeSensitive) => {
      analyzeAbortRef.current?.abort();
      const controller = new AbortController();
      analyzeAbortRef.current = controller;

      setIsAnalyzing(true);
      setAnalyzeError(null);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            evidence: state.evidence,
            consentConfirmed: true,
            sensitiveConsentConfirmed: includeSensitive,
            ...(focusNote ? { focusNote } : {}),
          }),
        });
        const data = (await res.json()) as {
          insights?: Insight[];
          intentions?: WorkspaceState["intentions"];
          turningPoints?: TurningPoint[];
          butterflyConnections?: ButterflyConnection[];
          blindSpots?: BlindSpotItem[];
          missingQuestions?: WorkspaceState["missingQuestions"];
          analysisSummary?: WorkspaceState["analysisSummary"];
          cacheHit?: boolean;
          error?: string;
        };
        if (!res.ok) {
          setAnalyzeError(data.error ?? "Analysis failed.");
          return;
        }
        setState((prev) => ({
          ...prev,
          insights: data.insights ?? [],
          intentions: data.intentions ?? [],
          turningPoints: data.turningPoints ?? [],
          butterflyConnections: data.butterflyConnections ?? [],
          blindSpots: data.blindSpots ?? [],
          missingQuestions: data.missingQuestions ?? [],
          analysisSummary: data.analysisSummary ?? null,
        }));
        showToast(
          `${data.cacheHit ? "Cached result: " : "Analyzed "}${(data.insights ?? []).length} insight(s), ${(data.turningPoints ?? []).length} turning point(s), ${(data.blindSpots ?? []).length} blind spot(s).`
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setAnalyzeError(err instanceof Error ? err.message : "Network error during analysis.");
      } finally {
        if (analyzeAbortRef.current === controller) {
          analyzeAbortRef.current = null;
        }
        setIsAnalyzing(false);
      }
    });
  };

  const handleUpdateInsightStatus = (id: string, status: InsightStatus) => {
    setState((prev) => ({
      ...prev,
      insights: prev.insights.map((ins) => {
        if (ins.id !== id) return ins;
        return {
          ...ins,
          status,
          revisionHistory: [
            ...(ins.revisionHistory ?? []),
            {
              timestamp: new Date().toISOString(),
              previousTitle: ins.title,
              previousConclusion: ins.conclusion,
              previousConfidence: ins.confidence,
              previousStatus: ins.status,
              verdict: "manual_update",
              reason: `User updated status to ${status}.`,
              changedFields: ["status"],
            },
          ],
        };
      }),
    }));
  };

  const handleAnswerBlindSpot = (
    item: BlindSpotItem,
    answer: string,
    date: string | null
  ) => {
    const newId = generateEvidenceId("blindspot", date, answer, state.evidence.length);
    const newRecord: Evidence = {
      id: newId,
      source: `blind-spot-${item.monthOrCategory}`,
      date,
      category: "Personal Growth",
      excerpt: answer,
      observation: `Reflection answering blind spot: "${item.question}"`,
      privacy: "private",
      isPrivate: true,
      verified: true,
      sourceType: "reflection",
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      evidence: [...prev.evidence, newRecord],
      blindSpots: prev.blindSpots.map((b) =>
        b.id === item.id ? { ...b, answeredEvidenceId: newId } : b
      ),
    }));
    showToast("Saved reflection as Private evidence.");
  };

  const handleSubmitChallenge = async (payload: {
    insight: Insight;
    challengeMode: ChallengeMode;
    challengeReason: string;
    additionalEvidenceText: string;
    additionalEvidenceDate: string | null;
  }) => {
    runWithConsent("AI Courtroom Verification Pass", async () => {
      setIsVerifyingClaim(true);
      setCourtroomError(null);
      try {
        let updatedEvidence = state.evidence;
        if (payload.additionalEvidenceText) {
          const extraRec: Evidence = {
            id: generateEvidenceId(
              "courtroom-context",
              payload.additionalEvidenceDate,
              payload.additionalEvidenceText,
              state.evidence.length
            ),
            source: "courtroom-submission",
            date: payload.additionalEvidenceDate,
            category: "Context",
            excerpt: payload.additionalEvidenceText,
            observation: `Counter-evidence/context submitted during courtroom review of "${payload.insight.title}".`,
            privacy: "private",
            isPrivate: true,
            verified: true,
            sourceType: "reflection",
            createdAt: new Date().toISOString(),
          };
          updatedEvidence = [...state.evidence, extraRec];
        }

        const res = await fetch("/api/courtroom", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            insight: payload.insight,
            evidence: updatedEvidence,
            challengeMode: payload.challengeMode,
            challengeReason: payload.challengeReason,
            additionalEvidenceText: payload.additionalEvidenceText || undefined,
            additionalEvidenceDate: payload.additionalEvidenceDate,
            consentConfirmed: true,
          }),
        });
        const data = (await res.json()) as {
          record?: CourtroomRecord;
          error?: string;
        };
        if (!res.ok || !data.record) {
          setCourtroomError(data.error ?? "Verification failed.");
          return;
        }
        const record = data.record;
        setState((prev) => ({
          ...prev,
          evidence: updatedEvidence,
          courtroomRecords: [record, ...prev.courtroomRecords],
          insights: prev.insights.map((ins) => {
            if (ins.id !== payload.insight.id) return ins;
            const prevMinor = Number((ins.version ?? "1.0").split(".")[1] ?? "0");
            const nextVersion = `1.${prevMinor + 1}`;
            const nextStatus: InsightStatus =
              record.verdict === "supported"
                ? "accepted"
                : record.verdict === "revised"
                  ? "revised"
                  : record.verdict === "rejected"
                    ? "rejected"
                    : "pending";
            return {
              ...ins,
              version: nextVersion,
              title: record.revisedTitle || ins.title,
              conclusion: record.revisedConclusion || ins.conclusion,
              confidence: record.revisedConfidence || ins.confidence,
              status: nextStatus,
              supportingEvidenceIds:
                record.supportingEvidenceIds.length > 0
                  ? record.supportingEvidenceIds
                  : ins.supportingEvidenceIds,
              contradictoryEvidenceIds:
                record.contradictoryEvidenceIds.length > 0
                  ? record.contradictoryEvidenceIds
                  : ins.contradictoryEvidenceIds,
              revisionHistory: [
                ...(ins.revisionHistory ?? []),
                {
                  timestamp: record.timestamp,
                  previousTitle: ins.title,
                  previousConclusion: ins.conclusion,
                  previousConfidence: ins.confidence,
                  previousStatus: ins.status,
                  verdict: record.verdict,
                  challengeMode: record.challengeMode,
                  reason: record.challengeReason,
                  changedFields: record.whatChanged,
                  explanation: record.rationale,
                },
              ],
            };
          }),
        }));
        showToast(`Courtroom verdict: ${record.verdict.replace("_", " ")}.`);
      } catch (err) {
        setCourtroomError(err instanceof Error ? err.message : "Network error in courtroom.");
      } finally {
        setIsVerifyingClaim(false);
      }
    });
  };

  const handleAsk = async (question: string) => {
    runWithConsent("Ask ANVAY Conversation", async () => {
      setIsAsking(true);
      setAskError(null);
      const userMsg: ChatMessage = {
        id: `USR-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, chatMessages: [...prev.chatMessages, userMsg] }));
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            evidence: state.evidence,
            insights: state.insights,
            history: state.chatMessages.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            consentConfirmed: true,
          }),
        });
        const data = (await res.json()) as {
          answer?: string;
          citedEvidenceIds?: string[];
          rejectedCitationIds?: string[];
          uncertaintyNote?: string;
          followUpQuestion?: string | null;
          toolTraces?: ChatMessage["toolTraces"];
          error?: string;
        };
        if (!res.ok || !data.answer) {
          setAskError(data.error ?? "Could not generate an answer.");
          return;
        }
        const assistantMsg: ChatMessage = {
          id: `AST-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          citedEvidenceIds: data.citedEvidenceIds ?? [],
          rejectedCitationIds: data.rejectedCitationIds ?? [],
          uncertaintyNote: data.uncertaintyNote,
          followUpQuestion: data.followUpQuestion ?? null,
          toolTraces: data.toolTraces ?? [],
          timestamp: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, assistantMsg],
        }));
      } catch (err) {
        setAskError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setIsAsking(false);
      }
    });
  };

  const handleGeneratePlans = async (constraints?: string) => {
    runWithConsent("Future Architect Plan Generation", async () => {
      setIsPlanning(true);
      setPlanError(null);
      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            evidence: state.evidence,
            insights: state.insights,
            constraints,
            consentConfirmed: true,
          }),
        });
        const data = (await res.json()) as {
          priorities?: StrategicPriority[];
          quarters?: QuarterMilestone[];
          plans?: ActionPlanItem[];
          error?: string;
        };
        if (!res.ok) {
          setPlanError(data.error ?? "Plan generation failed.");
          return;
        }
        setState((prev) => ({
          ...prev,
          strategicPriorities: data.priorities ?? [],
          quarterMilestones: data.quarters ?? [],
          plans: data.plans ?? [],
        }));
        showToast("Generated strategic priorities and Q1–Q4 roadmap.");
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setIsPlanning(false);
      }
    });
  };

  const handleUpdatePriorityStatus = (id: string, status: PriorityStatus) => {
    setState((prev) => ({
      ...prev,
      strategicPriorities: prev.strategicPriorities.map((p) =>
        p.id === id ? { ...p, status } : p
      ),
    }));
  };

  const handleToggleAction = (planId: string, actionId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id !== planId
          ? p
          : {
              ...p,
              weeklyActions: p.weeklyActions.map((a) =>
                a.id === actionId ? { ...a, completed: !a.completed } : a
              ),
            }
      ),
    }));
  };

  const handleAddAction = (planId: string, title: string, weekLabel: string, cadence: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id !== planId
          ? p
          : {
              ...p,
              weeklyActions: [
                ...p.weeklyActions,
                {
                  id: `ACT-C-${Date.now().toString(36).toUpperCase()}`,
                  title,
                  weekLabel,
                  cadence,
                  completed: false,
                },
              ],
            }
      ),
    }));
  };

  const handleDeleteAction = (planId: string, actionId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id !== planId
          ? p
          : { ...p, weeklyActions: p.weeklyActions.filter((a) => a.id !== actionId) }
      ),
    }));
  };

  const handleDeletePlan = (planId: string) => {
    setState((prev) => ({ ...prev, plans: prev.plans.filter((p) => p.id !== planId) }));
  };

  const handleUpdatePlanGoal = (planId: string, newGoal: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === planId ? { ...p, goal: newGoal } : p)),
    }));
  };

  const handleExploreAlternateFutures = async (selectedHabits: string[], constraints?: string) => {
    runWithConsent("Alternate Futures Scenario Exploration", async () => {
      setIsSimulating(true);
      setScenarioError(null);
      try {
        const res = await fetch("/api/alternate-futures", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            evidence: state.evidence,
            insights: state.insights,
            selectedHabits,
            constraints,
            consentConfirmed: true,
          }),
        });
        const data = (await res.json()) as {
          scenarios?: AlternateScenario[];
          error?: string;
        };
        if (!res.ok) {
          setScenarioError(data.error ?? "Scenario exploration failed.");
          return;
        }
        setState((prev) => ({ ...prev, scenarios: data.scenarios ?? [] }));
        showToast("Generated hypothetical scenarios.");
      } catch (err) {
        setScenarioError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setIsSimulating(false);
      }
    });
  };

  const handleGenerateStory = async (params: {
    approvedEvidenceIds: string[];
    tone: "editorial" | "concise" | "reflective";
  }) => {
    runWithConsent("Privacy-Safe Story Studio Generation", async () => {
      setIsGeneratingStory(true);
      setStoryError(null);
      try {
        // Defense in depth: omit BOTH private and sensitive records before calling /api/story
        const publicOnlyEvidence = state.evidence.filter(
          (e) => getPrivacyLevel(e) === "public"
        );
        const privateBlockedLocally = state.evidence.filter(
          (e) => getPrivacyLevel(e) === "private"
        ).length;
        const sensitiveBlockedLocally = state.evidence.filter(
          (e) => getPrivacyLevel(e) === "sensitive"
        ).length;

        const approvedSet = new Set(
          publicOnlyEvidence
            .filter((e) => params.approvedEvidenceIds.includes(e.id))
            .map((e) => e.id)
        );
        const safeInsights = state.insights.filter((ins) => {
          const refs = [...ins.supportingEvidenceIds, ...ins.contradictoryEvidenceIds];
          return refs.length > 0 && refs.every((id) => approvedSet.has(id));
        });
        const safeInsightIds = new Set(safeInsights.map((i) => i.id));
        const safePlans = state.plans.filter(
          (p) =>
            p.evidenceIds.length > 0 &&
            p.evidenceIds.every((id) => approvedSet.has(id)) &&
            p.insightIds.every((id) => safeInsightIds.has(id))
        );

        const res = await fetch("/api/story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            evidence: publicOnlyEvidence,
            approvedEvidenceIds: params.approvedEvidenceIds,
            insights: safeInsights,
            plans: safePlans,
            tone: params.tone,
            consentConfirmed: true,
          }),
        });
        const data = (await res.json()) as {
          story?: PublicStory;
          error?: string;
        };
        if (!res.ok || !data.story) {
          setStoryError(data.error ?? "Story generation failed.");
          return;
        }
        const merged: PublicStory = {
          ...data.story,
          firewallReport: {
            ...data.story.firewallReport,
            privateEvidenceBlocked:
              data.story.firewallReport.privateEvidenceBlocked + privateBlockedLocally,
            sensitiveEvidenceBlocked:
              (data.story.firewallReport.sensitiveEvidenceBlocked ?? 0) +
              sensitiveBlockedLocally,
            insightsBlocked:
              data.story.firewallReport.insightsBlocked +
              (state.insights.length - safeInsights.length),
            plansBlocked:
              data.story.firewallReport.plansBlocked +
              (state.plans.length - safePlans.length),
          },
        };
        setState((prev) => ({ ...prev, story: merged }));
        showToast("Generated privacy-safe Life Wrapped slides.");
      } catch (err) {
        setStoryError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setIsGeneratingStory(false);
      }
    });
  };

  const handleToggleSectionExcluded = (sectionId: string) => {
    setState((prev) => {
      if (!prev.story) return prev;
      return {
        ...prev,
        story: {
          ...prev.story,
          sections: prev.story.sections.map((s) =>
            s.id === sectionId ? { ...s, excluded: !s.excluded } : s
          ),
        },
      };
    });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => {
              setShowLanding(true);
              setMobileMenuOpen(false);
            }}
            aria-label="Return to ANVAY landing page"
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "rgba(150, 223, 193, 0.16)", color: "#a7e5cb" }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-editorial text-lg font-semibold leading-none tracking-wide text-[#f7f4ec]">
                ANVAY
              </p>
              <p className="mt-0.5 text-[10px] text-[#9ab3a8]">
                Your Year, Reconsidered
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === "light" ? "dark" : "light",
              }))
            }
            aria-label={`Switch to ${state.theme === "light" ? "dark" : "light"} mode`}
            className="rounded-lg p-1.5 text-[#b6c7bf] hover:bg-white/10 hover:text-white"
          >
            {state.theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setPaletteOpen(true);
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-xs text-[#c8d6cf] transition-colors hover:bg-white/12"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            Quick jump…
          </span>
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl+K
          </kbd>
        </button>

        <nav aria-label="Main workspace navigation" className="space-y-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveNav(id);
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? "page" : undefined}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? "var(--bg-sidebar-active)"
                    : "transparent",
                  color: active
                    ? "var(--text-sidebar-active)"
                    : "var(--text-sidebar)",
                }}
              >
                <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-white/10 pt-3 text-xs">
        <button
          type="button"
          onClick={() => {
            setActiveNav("story");
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-[#c8d6cf] hover:bg-white/10"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#86d4b5]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#f7f4ec]">
              Privacy Firewall
            </p>
            <p className="truncate text-[10px] text-[#9ab3a8]">
              {stats.privateCount} private · {stats.sensitiveCount} sensitive
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={handleClearAll}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear Data
        </button>
      </div>
    </div>
  );

  if (showLanding) {
    return (
      <>
        <LandingPage
          theme={state.theme}
          hasExistingData={state.evidence.length > 0}
          evidenceCount={state.evidence.length}
          onToggleTheme={() =>
            setState((prev) => ({
              ...prev,
              theme: prev.theme === "light" ? "dark" : "light",
            }))
          }
          onEnterWorkspace={(section) => {
            if (section) setActiveNav(section);
            setShowLanding(false);
          }}
          onLoadDemo={handleLoadDemo}
        />
        <CommandPalette
          open={paletteOpen}
          evidence={state.evidence}
          theme={state.theme}
          onClose={() => setPaletteOpen(false)}
          onNavigate={(section) => {
            setActiveNav(section);
            setShowLanding(false);
          }}
          onInspectEvidence={(id) => {
            setShowLanding(false);
            setInspectedEvidenceId(id);
          }}
          onRunAnalysis={() => {
            setShowLanding(false);
            handleRunAnalysis();
          }}
          onLoadDemo={handleLoadDemo}
          onToggleTheme={() =>
            setState((prev) => ({
              ...prev,
              theme: prev.theme === "light" ? "dark" : "light",
            }))
          }
        />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#1f5c45] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Forest Emerald Desktop Sidebar */}
      <aside
        className="no-print hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen"
        style={{ backgroundColor: "var(--bg-sidebar)" }}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Header */}
      <header
        className="no-print flex items-center justify-between px-4 py-3 text-[#f7f4ec] lg:hidden"
        style={{ backgroundColor: "var(--bg-sidebar)" }}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#a7e5cb]" aria-hidden="true" />
          <span className="font-editorial text-lg font-semibold">ANVAY</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg bg-white/10 p-1.5"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="h-full w-60"
            style={{ backgroundColor: "var(--bg-sidebar)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Canvas */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8"
      >
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-5 right-5 z-40 rounded-full px-4 py-2 text-xs font-medium text-white shadow-xl"
            style={{ backgroundColor: "var(--bg-sidebar)" }}
          >
            {toast}
          </div>
        )}

        {activeNav === "overview" && (
          <OverviewSection
            evidence={state.evidence}
            stats={stats}
            insights={state.insights}
            intentions={state.intentions}
            turningPoints={state.turningPoints}
            blindSpots={state.blindSpots}
            strategicPriorities={state.strategicPriorities}
            analysisSummary={state.analysisSummary}
            geminiStatus={geminiStatus}
            isVerifyingModel={isVerifyingModel}
            isAnalyzing={isAnalyzing}
            demoLoaded={state.demoLoaded}
            error={analyzeError}
            onVerifyModel={handleVerifyModel}
            onLoadDemo={handleLoadDemo}
            onRunAnalysis={handleRunAnalysis}
            onUpdateInsightStatus={handleUpdateInsightStatus}
            onInspectEvidence={setInspectedEvidenceId}
            onNavigate={setActiveNav}
            onChallengeInsight={(id) => {
              setSelectedCourtroomId(id);
              setActiveNav("courtroom");
            }}
            onClearAll={handleClearAll}
          />
        )}

        {activeNav === "vault" && (
          <VaultSection
            evidence={state.evidence}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            lastReports={lastReports}
            uploadError={uploadError}
            onIngest={handleIngest}
            onAddManualEvidence={handleAddManualEvidence}
            onUpdateEvidence={handleUpdateEvidence}
            onDeleteEvidence={handleDeleteEvidence}
            onBulkPrivacy={handleBulkPrivacy}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "fingerprint" && (
          <LifeFingerprintSection
            evidence={state.evidence}
            stats={stats}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "turning-points" && (
          <TurningPointsSection
            turningPoints={state.turningPoints}
            connections={state.butterflyConnections}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "courtroom" && (
          <CourtroomSection
            insights={state.insights}
            evidence={state.evidence}
            courtroomRecords={state.courtroomRecords}
            selectedInsightId={selectedCourtroomId}
            isVerifying={isVerifyingClaim}
            error={courtroomError}
            onSelectInsight={setSelectedCourtroomId}
            onSubmitChallenge={handleSubmitChallenge}
            onUpdateInsightStatus={handleUpdateInsightStatus}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "blind-spots" && (
          <BlindSpotsSection
            blindSpots={state.blindSpots}
            stats={stats}
            onAnswerBlindSpot={handleAnswerBlindSpot}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "butterfly" && (
          <ButterflyEffectSection
            turningPoints={state.turningPoints}
            connections={state.butterflyConnections}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "ask" && (
          <AskSection
            evidence={state.evidence}
            messages={state.chatMessages}
            isAsking={isAsking}
            error={askError}
            onAsk={handleAsk}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "future" && (
          <FutureSection
            evidence={state.evidence}
            insights={state.insights}
            priorities={state.strategicPriorities}
            quarters={state.quarterMilestones}
            plans={state.plans}
            scenarios={state.scenarios}
            isPlanning={isPlanning}
            isSimulating={isSimulating}
            planError={planError}
            scenarioError={scenarioError}
            onGeneratePlans={handleGeneratePlans}
            onUpdatePriorityStatus={handleUpdatePriorityStatus}
            onToggleAction={handleToggleAction}
            onAddAction={handleAddAction}
            onDeleteAction={handleDeleteAction}
            onDeletePlan={handleDeletePlan}
            onUpdatePlanGoal={handleUpdatePlanGoal}
            onExploreAlternateFutures={handleExploreAlternateFutures}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "story" && (
          <StorySection
            evidence={state.evidence}
            insights={state.insights}
            plans={state.plans}
            story={state.story}
            isGenerating={isGeneratingStory}
            error={storyError}
            onGenerateStory={handleGenerateStory}
            onToggleSectionExcluded={handleToggleSectionExcluded}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}
      </main>

      <ConsentModal
        open={consentModalOpen}
        pendingActionLabel={pendingActionLabel}
        sensitiveCount={stats.sensitiveCount}
        onConfirm={handleConfirmConsent}
        onCancel={() => {
          pendingActionRef.current = null;
          setConsentModalOpen(false);
        }}
        onClearData={handleClearAll}
      />

      <EvidenceDrawer
        evidence={inspectedEvidence}
        requestedId={inspectedEvidenceId}
        onClose={() => setInspectedEvidenceId(null)}
      />

      <CommandPalette
        open={paletteOpen}
        evidence={state.evidence}
        theme={state.theme}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveNav}
        onInspectEvidence={setInspectedEvidenceId}
        onRunAnalysis={() => handleRunAnalysis()}
        onLoadDemo={handleLoadDemo}
        onToggleTheme={() =>
          setState((prev) => ({
            ...prev,
            theme: prev.theme === "light" ? "dark" : "light",
          }))
        }
      />
    </div>
  );
}
