import { NextResponse } from "next/server";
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
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { CourtroomRecord } from "@/lib/types";

const COURTROOM_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's AI Courtroom — an independent, skeptical verification reviewer.
You are NOT defending the original insight. Your job is to examine:
1. The original claim (title, conclusion, confidence, cited IDs)
2. Supporting evidence excerpts
3. Contradictory evidence excerpts
4. The user's challenge reason and any additional evidence text they supplied

Return an honest verdict:
- "supported": the original claim withstands scrutiny with solid evidence.
- "revised": the claim is directionally supported but overstated, imprecise, or needs adjustment (provide revisedTitle, revisedConclusion, revisedConfidence).
- "rejected": the claim is contradicted or invalidated by stronger evidence.
- "insufficient_evidence": neither confirmation nor refutation is adequately supported by the record.

List concrete changes in whatChanged. Cite ONLY exact evidence IDs present in the ledger.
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
    challengeReason,
    additionalEvidenceText,
  } = parsed.data;
  const validIdSet = new Set(evidence.map((e) => e.id));

  const compactLedger = evidence.map((e) => ({
    id: e.id,
    date: e.date,
    category: e.category,
    excerpt: e.excerpt,
    observation: e.observation,
    ...(typeof e.amount === "number" ? { amount: e.amount, currency: e.currency } : {}),
  }));

  const prompt = [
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
    const rejectedCitationIds = [...sup.rejected, ...con.rejected];

    const record: CourtroomRecord = {
      id: `CRT-${stableHash(`${insight.id}|${Date.now()}`).toUpperCase()}`,
      insightId: insight.id,
      timestamp: new Date().toISOString(),
      challengeReason,
      ...(additionalEvidenceText?.trim()
        ? { additionalEvidenceText: additionalEvidenceText.trim() }
        : {}),
      verdict: data.verdict,
      rationale: data.rationale,
      revisedTitle: data.revisedTitle,
      revisedConclusion: data.revisedConclusion,
      revisedConfidence: data.revisedConfidence,
      supportingEvidenceIds: sup.valid,
      contradictoryEvidenceIds: con.valid,
      rejectedCitationIds,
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
