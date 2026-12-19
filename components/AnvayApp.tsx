"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Compass,
  Database,
  Gavel,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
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
  generateEvidenceId,
} from "@/lib/evidence-utils";
import type {
  ActionPlanItem,
  AlternateScenario,
  ChatMessage,
  CourtroomRecord,
  Evidence,
  IngestionFileReport,
  Insight,
  InsightStatus,
  MissingChapterQuestion,
  NavSection,
  PublicStory,
  WorkspaceState,
} from "@/lib/types";
import { ConsentModal } from "@/components/modals/ConsentModal";
import { EvidenceDrawer } from "@/components/modals/EvidenceDrawer";
import { AskSection } from "@/components/sections/AskSection";
import { CourtroomSection } from "@/components/sections/CourtroomSection";
import { FutureSection } from "@/components/sections/FutureSection";
import { OverviewSection } from "@/components/sections/OverviewSection";
import { StorySection } from "@/components/sections/StorySection";
import { TimelineSection } from "@/components/sections/TimelineSection";
import { VaultSection } from "@/components/sections/VaultSection";

interface GeminiStatus {
  configured: boolean;
  model: string;
  modelAvailable?: boolean;
  availableModels?: string[];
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
  { id: "timeline", label: "Timeline", icon: CalendarDays },
  { id: "courtroom", label: "AI Courtroom", icon: Gavel },
  { id: "ask", label: "Ask ANVAY", icon: MessageSquareText },
  { id: "future", label: "Future Architect", icon: Compass },
  { id: "story", label: "Story Studio", icon: BookOpen },
];

export function AnvayApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<WorkspaceState>(EMPTY_WORKSPACE_STATE);
  const [activeNav, setActiveNav] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Citation drawer & courtroom selection
  const [inspectedEvidenceId, setInspectedEvidenceId] = useState<string | null>(null);
  const [selectedCourtroomId, setSelectedCourtroomId] = useState<string | null>(null);

  // Gemini status
  const [geminiStatus, setGeminiStatus] = useState<GeminiStatus | null>(null);
  const [isVerifyingModel, setIsVerifyingModel] = useState(false);

  // Consent gate
  const pendingActionRef = useRef<(() => Promise<void>) | null>(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [pendingActionLabel, setPendingActionLabel] = useState<string | null>(null);

  // Toast / inline status messages
  const [toast, setToast] = useState<{ kind: "success" | "info"; text: string } | null>(null);

  // Per-module loading & error states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [lastReports, setLastReports] = useState<IngestionFileReport[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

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

  const showToast = useCallback((text: string, kind: "success" | "info" = "success") => {
    setToast({ text, kind });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  }, []);

  // Load workspace from IndexedDB and probe Gemini status on mount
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

  // Persist workspace to IndexedDB after hydration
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

  // Require explicit consent before sending personal data to Gemini
  const runWithConsent = useCallback(
    (label: string, action: () => Promise<void>) => {
      if (state.consentConfirmed) {
        void action();
        return;
      }
      if (pendingActionLabel !== label) {
        setPendingActionLabel(label);
      }
      pendingActionRef.current = action;
      setConsentModalOpen(true);
    },
    [state.consentConfirmed, pendingActionLabel]
  );

  const handleConfirmConsent = () => {
    const nextAction = pendingActionRef.current;
    pendingActionRef.current = null;
    setConsentModalOpen(false);
    setState((prev) => ({
      ...prev,
      consentConfirmed: true,
      consentTimestamp: new Date().toISOString(),
    }));
    if (nextAction) void nextAction();
  };

  const handleVerifyModel = async () => {
    setIsVerifyingModel(true);
    try {
      const res = await fetch("/api/status?verify=true");
      const data = (await res.json()) as GeminiStatus;
      setGeminiStatus(data);
      showToast(
        data.modelAvailable
          ? `Verified Gemini model: ${data.model}`
          : "Checked Gemini model list.",
        "info"
      );
    } catch {
      showToast("Could not reach /api/status verification endpoint.", "info");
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
      missingQuestions: [],
      courtroomRecords: [],
      plans: [],
      scenarios: [],
      story: null,
      chatMessages: [],
      analysisSummary: null,
      demoLoaded: true,
    }));
    showToast(
      `Loaded ${demoEvidence.length} synthetic 2026 input records (no pre-generated AI answers).`
    );
  };

  const handleClearAll = async () => {
    const confirmed = window.confirm(
      "Clear all evidence, insights, plans, chat history, and stories from this browser's IndexedDB?"
    );
    if (!confirmed) return;
    await clearWorkspaceState();
    setState(EMPTY_WORKSPACE_STATE);
    setLastReports([]);
    setAnalyzeError(null);
    setUploadError(null);
    setCourtroomError(null);
    setAskError(null);
    setPlanError(null);
    setScenarioError(null);
    setStoryError(null);
    setConsentModalOpen(false);
    showToast("Cleared all local workspace data.", "info");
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
        `Processing ${payload.files.length} file(s)${payload.pastedText ? " + pasted text" : ""}…`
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
        setLastReports(data.reports ?? []);
        if (incoming.length > 0) {
          setState((prev) => {
            const existingIds = new Set(prev.evidence.map((e) => e.id));
            const unique = incoming.filter((e) => !existingIds.has(e.id));
            return {
              ...prev,
              evidence: [...prev.evidence, ...unique],
            };
          });
          showToast(`Added ${incoming.length} evidence record(s) (defaulted to Private).`);
        }
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : "Network error during ingestion."
        );
      } finally {
        setIsUploading(false);
        setUploadProgress(null);
      }
    };

    if (payload.useAi) {
      runWithConsent("Gemini Multimodal Evidence Extraction", execute);
    } else {
      await execute();
    }
  };

  const handleUpdateEvidence = (id: string, patch: Partial<Evidence>) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const handleDeleteEvidence = (id: string) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.filter((e) => e.id !== id),
    }));
    showToast("Evidence record removed.", "info");
  };

  const handleBulkPrivacy = (isPrivate: boolean) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((e) => ({ ...e, isPrivate })),
    }));
    showToast(
      isPrivate
        ? "Marked all evidence records as Private."
        : "Marked all evidence records as Public."
    );
  };

  const handleRunAnalysis = (focusNote?: string) => {
    runWithConsent("Annual Intelligence Engine Analysis", async () => {
      setIsAnalyzing(true);
      setAnalyzeError(null);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            evidence: state.evidence,
            consentConfirmed: true,
            ...(focusNote ? { focusNote } : {}),
          }),
        });
        const data = (await res.json()) as {
          insights?: Insight[];
          intentions?: WorkspaceState["intentions"];
          missingQuestions?: MissingChapterQuestion[];
          analysisSummary?: WorkspaceState["analysisSummary"];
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
          missingQuestions: data.missingQuestions ?? [],
          analysisSummary: data.analysisSummary ?? null,
        }));
        showToast(
          `Generated ${(data.insights ?? []).length} citation-validated insight(s).`
        );
      } catch (err) {
        setAnalyzeError(
          err instanceof Error ? err.message : "Network error during analysis."
        );
      } finally {
        setIsAnalyzing(false);
      }
    });
  };

  const handleUpdateInsightStatus = (id: string, status: InsightStatus) => {
    setState((prev) => ({
      ...prev,
      insights: prev.insights.map((ins) => {
        if (ins.id !== id) return ins;
        const revisionHistory = [
          ...(ins.revisionHistory ?? []),
          {
            timestamp: new Date().toISOString(),
            previousTitle: ins.title,
            previousConclusion: ins.conclusion,
            previousConfidence: ins.confidence,
            previousStatus: ins.status,
            verdict: "manual_update" as const,
            reason: `User changed status to ${status}.`,
            changedFields: ["status"],
          },
        ];
        return { ...ins, status, revisionHistory };
      }),
    }));
  };

  const handleAnswerMissingQuestion = (
    question: MissingChapterQuestion,
    answer: string,
    date: string | null
  ) => {
    const newId = generateEvidenceId(
      "reflection-gap",
      date,
      answer,
      state.evidence.length
    );
    const newRecord: Evidence = {
      id: newId,
      source: `missing-chapter-${question.monthOrCategory}`,
      date,
      category: "Reflection",
      excerpt: answer,
      observation: `User reflection answering missing-chapter prompt: "${question.question}"`,
      isPrivate: true,
      verified: true,
      sourceType: "reflection",
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      evidence: [...prev.evidence, newRecord],
      missingQuestions: prev.missingQuestions.map((q) =>
        q.id === question.id ? { ...q, answeredEvidenceId: newId } : q
      ),
    }));
    showToast("Saved reflection as private evidence. Re-run Analysis to update insights.");
  };

  const handleSubmitChallenge = async (payload: {
    insight: Insight;
    challengeReason: string;
    additionalEvidenceText: string;
    additionalEvidenceDate: string | null;
  }) => {
    runWithConsent("AI Courtroom Independent Verification", async () => {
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
            source: "courtroom-user-submission",
            date: payload.additionalEvidenceDate,
            category: "Context",
            excerpt: payload.additionalEvidenceText,
            observation: `Additional evidence submitted while challenging insight "${payload.insight.title}".`,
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
          setCourtroomError(data.error ?? "Courtroom verification failed.");
          return;
        }

        const record = data.record;
        setState((prev) => ({
          ...prev,
          evidence: updatedEvidence,
          courtroomRecords: [record, ...prev.courtroomRecords],
          insights: prev.insights.map((ins) => {
            if (ins.id !== payload.insight.id) return ins;
            const changedFields: string[] = [];
            const nextTitle = record.revisedTitle || ins.title;
            const nextConclusion = record.revisedConclusion || ins.conclusion;
            const nextConfidence = record.revisedConfidence || ins.confidence;
            const nextStatus: InsightStatus =
              record.verdict === "supported"
                ? "accepted"
                : record.verdict === "revised"
                  ? "revised"
                  : record.verdict === "rejected"
                    ? "rejected"
                    : "pending";
            if (nextTitle !== ins.title) changedFields.push("title");
            if (nextConclusion !== ins.conclusion) changedFields.push("conclusion");
            if (nextConfidence !== ins.confidence) changedFields.push("confidence");
            if (nextStatus !== ins.status) changedFields.push("status");
            return {
              ...ins,
              title: nextTitle,
              conclusion: nextConclusion,
              confidence: nextConfidence,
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
                  reason: record.challengeReason,
                  changedFields:
                    changedFields.length > 0 ? changedFields : ["verdict_logged"],
                },
              ],
            };
          }),
        }));
        showToast(`Courtroom verdict: ${record.verdict.replace("_", " ")}.`);
      } catch (err) {
        setCourtroomError(
          err instanceof Error ? err.message : "Network error in courtroom."
        );
      } finally {
        setIsVerifyingClaim(false);
      }
    });
  };

  const handleAsk = async (question: string) => {
    runWithConsent("Ask ANVAY Grounded Conversation", async () => {
      setIsAsking(true);
      setAskError(null);
      const userMsg: ChatMessage = {
        id: `USR-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, userMsg],
      }));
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
        setAskError(err instanceof Error ? err.message : "Network error in Ask ANVAY.");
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
          plans?: ActionPlanItem[];
          error?: string;
        };
        if (!res.ok) {
          setPlanError(data.error ?? "Plan generation failed.");
          return;
        }
        setState((prev) => ({ ...prev, plans: data.plans ?? [] }));
        showToast(`Generated ${(data.plans ?? []).length} grounded action plan(s).`);
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : "Network error generating plan.");
      } finally {
        setIsPlanning(false);
      }
    });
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

  const handleUpdatePlanGoal = (planId: string, newGoal: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === planId ? { ...p, goal: newGoal } : p)),
    }));
  };

  const handleExploreAlternateFutures = async (
    selectedHabits: string[],
    constraints?: string
  ) => {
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
        showToast("Generated hypothetical alternate future scenarios.");
      } catch (err) {
        setScenarioError(
          err instanceof Error ? err.message : "Network error exploring scenarios."
        );
      } finally {
        setIsSimulating(false);
      }
    });
  };

  const handleGenerateStory = async (params: {
    approvedEvidenceIds: string[];
    tone: "editorial" | "concise" | "reflective";
  }) => {
    runWithConsent("Privacy-Safe Public Story Generation", async () => {
      setIsGeneratingStory(true);
      setStoryError(null);
      try {
        // Defense in depth: omit private records on the client before transmission AND
        // re-enforce the Privacy Firewall authoritatively on the server before calling Gemini.
        const publicOnlyEvidence = state.evidence.filter((e) => !e.isPrivate);
        const privateBlockedLocally = state.evidence.length - publicOnlyEvidence.length;
        const publicIdSet = new Set(
          publicOnlyEvidence
            .filter((e) => params.approvedEvidenceIds.includes(e.id))
            .map((e) => e.id)
        );
        const safeInsights = state.insights.filter((ins) => {
          const refs = [
            ...ins.supportingEvidenceIds,
            ...ins.contradictoryEvidenceIds,
          ];
          return refs.length > 0 && refs.every((id) => publicIdSet.has(id));
        });
        const safeInsightIds = new Set(safeInsights.map((i) => i.id));
        const safePlans = state.plans.filter(
          (p) =>
            p.evidenceIds.length > 0 &&
            p.evidenceIds.every((id) => publicIdSet.has(id)) &&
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
        const mergedStory: PublicStory = {
          ...data.story,
          firewallReport: {
            ...data.story.firewallReport,
            privateEvidenceBlocked:
              data.story.firewallReport.privateEvidenceBlocked + privateBlockedLocally,
            insightsBlocked:
              data.story.firewallReport.insightsBlocked +
              (state.insights.length - safeInsights.length),
            plansBlocked:
              data.story.firewallReport.plansBlocked +
              (state.plans.length - safePlans.length),
          },
        };
        setState((prev) => ({ ...prev, story: mergedStory }));
        showToast("Generated privacy-safe year-in-review story.");
      } catch (err) {
        setStoryError(err instanceof Error ? err.message : "Network error generating story.");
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

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-950/60">
            <Sparkles className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide text-slate-50">ANVAY</p>
            <p className="text-[11px] text-slate-400">Your Year, Reconsidered</p>
          </div>
        </div>

        <nav aria-label="Main workspace navigation" className="space-y-1">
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
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-violet-600/20 text-violet-100 border border-violet-500/35"
                    : "text-slate-400 border border-transparent hover:bg-[#131d36] hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#1f2b48] pt-4 text-xs">
        <div className="rounded-xl border border-[#1f2b48] bg-[#0e1527] p-3 space-y-1.5">
          <p className="flex items-center gap-1.5 font-medium text-slate-200">
            {geminiStatus?.configured ? (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            )}
            {geminiStatus?.configured ? "Gemini Server Ready" : "API Key Missing"}
          </p>
          <p className="truncate font-mono text-[10px] text-slate-400">
            {geminiStatus?.model ?? "checking…"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearAll}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear All Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-[#1f2b48] bg-[#0b1120]/95 lg:block lg:sticky lg:top-0 lg:h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Header */}
      <header className="no-print flex items-center justify-between border-b border-[#1f2b48] bg-[#0b1120] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-violet-400" aria-hidden="true" />
          <span className="font-bold tracking-wide text-slate-50">ANVAY</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg border border-[#2d3d64] p-1.5 text-slate-200"
          aria-label={mobileMenuOpen ? "Close menu" : "Open navigation menu"}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="h-full w-64 border-r border-[#1f2b48] bg-[#0b1120]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavContent()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:max-w-7xl lg:mx-auto w-full">
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`no-print fixed bottom-5 right-5 z-40 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl ${
              toast.kind === "success"
                ? "border-emerald-500/40 bg-[#0d1f1d] text-emerald-200"
                : "border-sky-500/40 bg-[#0e1929] text-sky-200"
            }`}
          >
            {toast.text}
          </div>
        )}

        {activeNav === "overview" && (
          <OverviewSection
            evidence={state.evidence}
            stats={stats}
            insights={state.insights}
            intentions={state.intentions}
            missingQuestions={state.missingQuestions}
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
            onAnswerMissingQuestion={handleAnswerMissingQuestion}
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
            onUpdateEvidence={handleUpdateEvidence}
            onDeleteEvidence={handleDeleteEvidence}
            onBulkPrivacy={handleBulkPrivacy}
            onInspectEvidence={setInspectedEvidenceId}
          />
        )}

        {activeNav === "timeline" && (
          <TimelineSection
            evidence={state.evidence}
            stats={stats}
            insights={state.insights}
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
            plans={state.plans}
            scenarios={state.scenarios}
            isPlanning={isPlanning}
            isSimulating={isSimulating}
            planError={planError}
            scenarioError={scenarioError}
            onGeneratePlans={handleGeneratePlans}
            onToggleAction={handleToggleAction}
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
    </div>
  );
}
