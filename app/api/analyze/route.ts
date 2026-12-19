import { NextResponse } from "next/server";
import {
  buildAnalysisCacheKey,
  sharedAnalysisCache,
} from "@/lib/analysis-cache";
import {
  computeDatasetStats,
  getPrivacyLevel,
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import {
  GeminiServiceError,
  generateStructured,
  getGeminiModelName,
} from "@/lib/gemini";
import {
  AnalyzeRequestSchema,
  GeminiAnalysisOutputSchema,
} from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkJsonBodySize,
  checkRateLimit,
  getClientKey,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type {
  BlindSpotItem,
  ButterflyConnection,
  Insight,
  IntentionComparison,
  MissingChapterQuestion,
  TurningPoint,
} from "@/lib/types";

const ANALYZE_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Annual Intelligence Engine.
Analyze the user's dated evidence ledger honestly and rigorously.
Requirements:
1. Provide yearInOneLine: one calm, grounded editorial sentence summarizing documented evidence without inventing feelings or scores.
2. Insights: identify patterns, achievements, obstacles, turning points, contradictions, and blind spots. Every insight MUST cite exact ledger IDs in supportingEvidenceIds and contradictoryEvidenceIds, include explanation, confidence, alternativeExplanations, limitations, and epistemicNote.
3. Turning Points: extract 3-8 meaningful chronological milestones, behavior shifts, decisions, patterns, or setbacks with short IDs (TP-1, TP-2, ...), explicit date (or null), and supporting evidenceIds.
4. Butterfly Connections: connect turning points using fromEventId and toEventId. Strictly classify relationshipType as "correlation", "plausible_influence", or "documented_causation" — NEVER present speculation as fact. Include uncertaintyNote and evidenceIds.
5. Blind Spots: surface missing months, underrepresented categories, contradictory records, repeated unresolved goals, and insufficient evidence. Explain whyItMatters and provide a specific reflection question. NEVER claim missing records mean an activity did not happen.
6. Intention vs Reality: compare explicitly stated goals against documented actions, outcomes, contradictions, and suggestedNextSteps.
7. Missing Questions: generate targeted reflection prompts for gaps.
`.trim();

export async function POST(request: Request) {
  const rl = checkRateLimit(request);
  if (!rl.allowed) {
    return safeErrorResponse({
      status: 429,
      code: "RATE_LIMITED",
      message: `Too many requests. Retry in ${rl.retryAfterSeconds}s.`,
    });
  }

  const sizeCheck = checkJsonBodySize(request);
  if (!sizeCheck.ok) {
    return safeErrorResponse({
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Request body exceeds the 1.5 MB limit.",
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return safeErrorResponse({
      status: 400,
      code: "INVALID_JSON",
      message: "Request body must be valid JSON.",
    });
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid analysis request payload.",
    });
  }

  // Respect sensitive record consent: strip sensitive records unless explicitly approved
  const includesSensitive = parsed.data.evidence.some(
    (e) => getPrivacyLevel(e) === "sensitive"
  );
  if (includesSensitive && parsed.data.sensitiveConsentConfirmed === false) {
    // Allow analysis to proceed with sensitive records excluded
  }
  const activeEvidence = parsed.data.sensitiveConsentConfirmed
    ? parsed.data.evidence
    : parsed.data.evidence.filter((e) => getPrivacyLevel(e) !== "sensitive");

  if (activeEvidence.length === 0) {
    return safeErrorResponse({
      status: 400,
      code: "NO_ELIGIBLE_EVIDENCE",
      message:
        "All records are marked Sensitive and sensitive-record processing consent was not granted.",
    });
  }

  const cacheKey = buildAnalysisCacheKey({
    evidence: activeEvidence,
    model: getGeminiModelName(),
    scopeKey: getClientKey(request),
    focusNote: parsed.data.focusNote,
  });
  const cachedPayload = sharedAnalysisCache.get(cacheKey);
  if (cachedPayload && typeof cachedPayload === "object") {
    return NextResponse.json(
      { ...(cachedPayload as Record<string, unknown>), cacheHit: true },
      { headers: { "X-Anvay-Cache": "HIT" } }
    );
  }

  const stats = computeDatasetStats(activeEvidence);
  const validIdSet = new Set(activeEvidence.map((e) => e.id));

  const compactLedger = activeEvidence.map((e) => ({
    id: e.id,
    date: e.date,
    source: e.source,
    category: e.category,
    excerpt: e.excerpt,
    observation: e.observation,
    ...(typeof e.amount === "number" ? { amount: e.amount, currency: e.currency } : {}),
    ...(e.contextNote ? { contextNote: e.contextNote } : {}),
  }));

  const userPrompt = [
    `Deterministic TypeScript Summary:`,
    `- Total records analyzed: ${stats.totalRecords} (${stats.datedRecords} dated, ${stats.undatedRecords} undated)`,
    `- Primary year: ${stats.year ?? "Mixed/Unknown"}`,
    `- Missing months: ${stats.missingMonths.length > 0 ? stats.missingMonths.join(", ") : "None"}`,
    `- Low-evidence categories (<=2 records): ${stats.lowEvidenceCategories.length > 0 ? stats.lowEvidenceCategories.join(", ") : "None"}`,
    `- Category counts: ${JSON.stringify(stats.categoryCounts)}`,
    `- Recorded expense sum: ${stats.totalExpenses} across ${stats.expenseRecordCount} numeric entries`,
    parsed.data.focusNote
      ? `\nUser focus note:\n${wrapUntrustedData("focus_note", parsed.data.focusNote)}`
      : "",
    `\nEvidence Ledger:\n${wrapUntrustedData("evidence_ledger", JSON.stringify(compactLedger, null, 2))}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, model } = await generateStructured({
      systemInstruction: ANALYZE_SYSTEM_PROMPT,
      contents: userPrompt,
      schema: GeminiAnalysisOutputSchema,
      temperature: 0.2,
    });

    let rejectedCitationsCount = 0;

    const insights: Insight[] = [];
    for (const raw of data.insights) {
      const sup = validateEvidenceReferences(raw.supportingEvidenceIds, validIdSet);
      const con = validateEvidenceReferences(raw.contradictoryEvidenceIds, validIdSet);
      const rejected = [...sup.rejected, ...con.rejected];
      rejectedCitationsCount += rejected.length;
      if (sup.valid.length === 0) continue;

      const id = `INS-${stableHash(`${raw.title}|${sup.valid.join(",")}`).toUpperCase()}`;
      insights.push({
        id,
        version: "1.0",
        title: raw.title,
        kind: raw.kind,
        conclusion: raw.conclusion,
        explanation: raw.explanation,
        supportingEvidenceIds: sup.valid,
        contradictoryEvidenceIds: con.valid,
        confidence:
          con.valid.length > 0 && raw.confidence === "strong"
            ? "moderate"
            : raw.confidence,
        alternativeExplanations: raw.alternativeExplanations,
        limitations: raw.limitations,
        epistemicNote: raw.epistemicNote,
        status: "pending",
        rejectedCitationIds: rejected,
        revisionHistory: [],
      });
    }

    if (insights.length === 0) {
      return safeErrorResponse({
        status: 502,
        code: "CITATION_VALIDATION_FAILED",
        message:
          "All generated insights lacked verifiable evidence IDs from your ledger. Please retry.",
      });
    }

    const turningPoints: TurningPoint[] = (data.turningPoints ?? []).map((tp, idx) => {
      const ev = validateEvidenceReferences(tp.evidenceIds, validIdSet);
      rejectedCitationsCount += ev.rejected.length;
      return {
        id: tp.id || `TP-${idx + 1}`,
        date: tp.date,
        title: tp.title,
        summary: tp.summary,
        impact: tp.impact,
        kind: tp.kind,
        evidenceIds: ev.valid,
        confidence: tp.confidence,
      };
    });

    const tpIdSet = new Set(turningPoints.map((t) => t.id));
    const butterflyConnections: ButterflyConnection[] = (
      data.butterflyConnections ?? []
    )
      .filter((c) => tpIdSet.has(c.fromEventId) && tpIdSet.has(c.toEventId))
      .map((c, idx) => {
        const ev = validateEvidenceReferences(c.evidenceIds, validIdSet);
        rejectedCitationsCount += ev.rejected.length;
        return {
          id: `BF-${stableHash(`${c.fromEventId}|${c.toEventId}|${idx}`).toUpperCase()}`,
          fromEventId: c.fromEventId,
          toEventId: c.toEventId,
          relationshipType: c.relationshipType,
          explanation: c.explanation,
          uncertaintyNote: c.uncertaintyNote,
          evidenceIds: ev.valid,
        };
      });

    const blindSpots: BlindSpotItem[] = (data.blindSpots ?? []).map((b, idx) => {
      const ev = validateEvidenceReferences(b.evidenceIds, validIdSet);
      rejectedCitationsCount += ev.rejected.length;
      return {
        id: `BS-${stableHash(`${b.kind}|${b.title}|${idx}`).toUpperCase()}`,
        kind: b.kind,
        title: b.title,
        summary: b.summary,
        whyItMatters: b.whyItMatters,
        question: b.question,
        monthOrCategory: b.monthOrCategory,
        evidenceIds: ev.valid,
      };
    });

    const intentions: IntentionComparison[] = data.intentions.map((item, idx) => {
      const src = validateEvidenceReferences(item.sourceEvidenceIds, validIdSet);
      const out = validateEvidenceReferences(item.outcomeEvidenceIds, validIdSet);
      const con = validateEvidenceReferences(item.contradictoryEvidenceIds, validIdSet);
      rejectedCitationsCount +=
        src.rejected.length + out.rejected.length + con.rejected.length;
      return {
        id: `INT-${stableHash(`${item.goal}|${idx}`).toUpperCase()}`,
        goal: item.goal,
        sourceEvidenceIds: src.valid,
        documentedActions: item.documentedActions ?? [],
        outcomeEvidenceIds: out.valid,
        contradictoryEvidenceIds: con.valid,
        alignment: item.alignment,
        assessment: item.assessment,
        unknownFactors: item.unknownFactors,
        suggestedNextSteps: item.suggestedNextSteps ?? [],
      };
    });

    const missingQuestions: MissingChapterQuestion[] = data.missingQuestions.map(
      (q, idx) => ({
        id: `GAP-${stableHash(`${q.monthOrCategory}|${q.question}|${idx}`).toUpperCase()}`,
        focusArea: q.focusArea,
        monthOrCategory: q.monthOrCategory,
        question: q.question,
        rationale: q.rationale,
      })
    );

    const responsePayload = {
      insights,
      turningPoints,
      butterflyConnections,
      blindSpots,
      intentions,
      missingQuestions,
      analysisSummary: {
        analyzedAt: new Date().toISOString(),
        model,
        evidenceCount: activeEvidence.length,
        rejectedCitationsCount,
        yearInOneLine: data.yearInOneLine,
        dataGaps: [
          ...stats.missingMonths.map((m) => `No evidence recorded for ${m}`),
          ...data.dataGaps,
        ],
      },
    };
    sharedAnalysisCache.set(cacheKey, responsePayload);
    return NextResponse.json(
      { ...responsePayload, cacheHit: false },
      { headers: { "X-Anvay-Cache": "MISS" } }
    );
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return safeErrorResponse({
        status: err.status,
        code: err.code,
        message: err.message,
      });
    }
    return safeErrorResponse({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Unexpected error during analysis.",
    });
  }
}
