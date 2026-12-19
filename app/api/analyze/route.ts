import { NextResponse } from "next/server";
import {
  computeDatasetStats,
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import { GeminiServiceError, generateStructured } from "@/lib/gemini";
import {
  AnalyzeRequestSchema,
  GeminiAnalysisOutputSchema,
} from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type {
  Insight,
  IntentionComparison,
  MissingChapterQuestion,
} from "@/lib/types";

const ANALYZE_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Annual Intelligence Engine.
Analyze the user's dated evidence ledger honestly and rigorously.
Requirements:
1. Identify meaningful patterns, achievements, recurring obstacles, turning points, contradictions, and blind spots.
2. For EVERY insight:
   - Cite ONLY exact IDs present in the evidence ledger inside supportingEvidenceIds and contradictoryEvidenceIds.
   - Actively look for contradictions between self-reported feelings/goals and logged behaviors/expenses/calendar events.
   - Provide explanation, uncertainty-aware confidence ("strong" | "moderate" | "weak"), alternativeExplanations, limitations, and an epistemicNote distinguishing observation vs interpretation and correlation vs causation.
3. For Intention vs Reality:
   - Extract ONLY explicitly stated goals found in the ledger.
   - Compare each against documented outcomes and contradictory records; mark alignment as "aligned", "partial", "conflicting", or "unknown".
4. For Missing Chapters:
   - Generate targeted, non-judgmental reflection questions specifically addressing missing months, low-evidence categories, and blind spots.
5. NEVER fabricate productivity, happiness, energy, or psychological scores.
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
      details: parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    });
  }

  const { evidence, focusNote } = parsed.data;
  const stats = computeDatasetStats(evidence);
  const validIdSet = new Set(evidence.map((e) => e.id));

  const compactLedger = evidence.map((e) => ({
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
    `- Total records: ${stats.totalRecords} (${stats.datedRecords} dated, ${stats.undatedRecords} undated)`,
    `- Primary year: ${stats.year ?? "Mixed/Unknown"}`,
    `- Missing months: ${stats.missingMonths.length > 0 ? stats.missingMonths.join(", ") : "None"}`,
    `- Low-evidence categories (<=2 records): ${stats.lowEvidenceCategories.length > 0 ? stats.lowEvidenceCategories.join(", ") : "None"}`,
    `- Category counts: ${JSON.stringify(stats.categoryCounts)}`,
    `- Recorded expense sum: ${stats.totalExpenses} across ${stats.expenseRecordCount} numeric entries`,
    focusNote ? `\nUser focus note:\n${wrapUntrustedData("focus_note", focusNote)}` : "",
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

      // Reject insight entirely if ZERO real supporting evidence IDs survive validation
      if (sup.valid.length === 0) {
        continue;
      }

      const id = `INS-${stableHash(`${raw.title}|${sup.valid.join(",")}`).toUpperCase()}`;
      insights.push({
        id,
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
          "All generated insights were rejected because they lacked verifiable evidence IDs from your ledger. Please retry analysis.",
      });
    }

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
        outcomeEvidenceIds: out.valid,
        contradictoryEvidenceIds: con.valid,
        alignment: item.alignment,
        assessment: item.assessment,
        unknownFactors: item.unknownFactors,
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

    return NextResponse.json({
      insights,
      intentions,
      missingQuestions,
      analysisSummary: {
        analyzedAt: new Date().toISOString(),
        model,
        evidenceCount: evidence.length,
        rejectedCitationsCount,
        dataGaps: [
          ...stats.missingMonths.map((m) => `No evidence recorded for ${m}`),
          ...data.dataGaps,
        ],
      },
    });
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
