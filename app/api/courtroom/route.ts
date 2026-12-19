import { NextResponse } from "next/server";
import { selectRelevantEvidence } from "@/lib/context-selector";
import {
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import { GeminiServiceError, generateStructured } from "@/lib/gemini";
import {
  CourtroomRequestSchema,
  GeminiCourtroomOutputSchema,
} from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkJsonBodySize,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { CourtroomRecord } from "@/lib/types";

const MODE_LABELS: Record<string, string> = {
  disagree: "User disagrees with the claim",
  context: "User is providing additional context",
  counter_evidence: "User is submitting counter-evidence",
  alternative: "User is requesting an alternative interpretation",
  reconsider: "User is asking for a full reconsideration",
};

const COURTROOM_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's AI Courtroom — an independent, skeptical verification reviewer.
Your role is NOT to defend the original claim. Carefully re-evaluate the claim using:
- Original claim (title, conclusion, confidence, citations)
- Supporting & contradictory evidence excerpts
- Challenge mode & user's reason
- Any newly provided context or counter-evidence

Return an honest verdict:
- "supported": withstands scrutiny with strong evidence.
- "revised": directionally valid but needs nuancing, narrowing, or confidence update (always provide revisedTitle, revisedConclusion, revisedConfidence).
- "rejected": invalidated by contradictory evidence.
- "insufficient_evidence": evidence does not support confirming or refuting.

Clearly list what changed and why in whatChanged. Cite ONLY exact evidence IDs present in the ledger.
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

  const parsed = CourtroomRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid courtroom challenge payload.",
    });
  }

  const {
    insight,
    evidence,
    challengeMode = "reconsider",
    challengeReason,
    additionalEvidenceText,
  } = parsed.data;
  const validIdSet = new Set(evidence.map((e) => e.id));

  // Always keep cited IDs plus top relevant evidence so Courtroom stays fast and focused
  const { selected } = selectRelevantEvidence({
    evidence,
    query: `${insight.title} ${insight.conclusion} ${challengeReason} ${additionalEvidenceText ?? ""}`,
    alwaysIncludeIds: [
      ...insight.supportingEvidenceIds,
      ...insight.contradictoryEvidenceIds,
    ],
    maxRecords: 40,
  });

  const compactLedger = selected.map((e) => ({
    id: e.id,
    date: e.date,
    category: e.category,
    excerpt: e.excerpt,
    observation: e.observation,
    ...(typeof e.amount === "number" ? { amount: e.amount, currency: e.currency } : {}),
  }));

  const prompt = [
    `Challenge Mode: ${MODE_LABELS[challengeMode] ?? challengeMode}`,
    `Original Insight Under Cross-Examination:`,
    wrapUntrustedData("original_insight", JSON.stringify(insight, null, 2)),
    `\nUser Challenge Reason:`,
    wrapUntrustedData("challenge_reason", challengeReason),
    additionalEvidenceText?.trim()
      ? `\nUser-Submitted Additional Evidence:\n${wrapUntrustedData("additional_evidence", additionalEvidenceText.trim())}`
      : "",
    `\nFull Evidence Ledger:\n${wrapUntrustedData("evidence_ledger", JSON.stringify(compactLedger, null, 2))}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, model } = await generateStructured({
      systemInstruction: COURTROOM_SYSTEM_PROMPT,
      contents: prompt,
      schema: GeminiCourtroomOutputSchema,
      temperature: 0.15,
    });

    const sup = validateEvidenceReferences(data.supportingEvidenceIds, validIdSet);
    const con = validateEvidenceReferences(data.contradictoryEvidenceIds, validIdSet);

    const record: CourtroomRecord = {
      id: `CRT-${stableHash(`${insight.id}|${Date.now()}`).toUpperCase()}`,
      insightId: insight.id,
      timestamp: new Date().toISOString(),
      challengeMode,
      challengeReason,
      ...(additionalEvidenceText?.trim()
        ? { additionalEvidenceText: additionalEvidenceText.trim() }
        : {}),
      verdict: data.verdict,
      rationale: data.rationale,
      originalTitle: insight.title,
      originalConclusion: insight.conclusion,
      revisedTitle: data.revisedTitle,
      revisedConclusion: data.revisedConclusion,
      revisedConfidence: data.revisedConfidence,
      supportingEvidenceIds: sup.valid,
      contradictoryEvidenceIds: con.valid,
      rejectedCitationIds: [...sup.rejected, ...con.rejected],
      whatChanged: data.whatChanged,
    };

    return NextResponse.json({ record, model });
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
      message: "Unexpected error during courtroom verification.",
    });
  }
}
