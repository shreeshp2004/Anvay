import { NextResponse } from "next/server";
import { selectRelevantEvidence } from "@/lib/context-selector";
import { validateEvidenceReferences } from "@/lib/evidence-utils";
import {
  GeminiServiceError,
  generateGroundedAnswerWithTools,
} from "@/lib/gemini";
import { AskRequestSchema, GeminiAskOutputSchema } from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkJsonBodySize,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";

const ASK_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are Ask ANVAY — an evidence-grounded conversational analyst for the user's year.
- ALWAYS call the deterministic tools (get_monthly_totals, get_category_counts, get_date_range_summary, lookup_evidence) for numeric questions, monthly trends, expense totals, date ranges, or finding specific records. Never do mental arithmetic when a tool provides exact TypeScript numbers.
- Cite ONLY exact evidence IDs present in the ledger inside citedEvidenceIds.
- State uncertainty clearly inside uncertaintyNote (mention missing months, undated entries, or small sample sizes).
- If evidence is insufficient to answer the question, DO NOT guess or fabricate — explicitly state what is missing and ask a specific, helpful followUpQuestion.
- Never fabricate productivity, happiness, energy, or psychological scores.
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

  const parsed = AskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid Ask ANVAY request payload.",
    });
  }

  const { question, evidence, insights, history } = parsed.data;
  const validIdSet = new Set(evidence.map((e) => e.id));

  // Efficiency: only send top relevant records in prompt; full ledger remains accessible via deterministic tools
  const { selected, omittedCount } = selectRelevantEvidence({
    evidence,
    query: question,
    maxRecords: 35,
  });

  const compactEvidenceList = selected.map((e) => ({
    id: e.id,
    date: e.date,
    category: e.category,
    source: e.source,
    excerpt: e.excerpt.slice(0, 320),
    observation: e.observation,
    ...(typeof e.amount === "number" ? { amount: e.amount, currency: e.currency } : {}),
  }));

  const historyBlock =
    history && history.length > 0
      ? `\nRecent Conversation Context:\n${wrapUntrustedData(
          "chat_history",
          history
            .slice(-8)
            .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
            .join("\n")
        )}`
      : "";

  const insightsBlock =
    insights && insights.length > 0
      ? `\nCurrent Validated Insights:\n${wrapUntrustedData(
          "insights",
          JSON.stringify(
            insights.map((i) => ({
              id: i.id,
              title: i.title,
              status: i.status,
              confidence: i.confidence,
              conclusion: i.conclusion,
              supportingEvidenceIds: i.supportingEvidenceIds,
            })),
            null,
            2
          )
        )}`
      : "";

  const userPrompt = [
    `User Question:\n${wrapUntrustedData("user_question", question)}`,
    historyBlock,
    insightsBlock,
    `\nSelected Relevant Evidence (${selected.length} of ${evidence.length}${omittedCount > 0 ? `; ${omittedCount} omitted from prompt — use lookup_evidence/get_monthly_totals tools for full ledger` : ""}):\n${wrapUntrustedData(
      "evidence_ledger",
      JSON.stringify(compactEvidenceList, null, 2)
    )}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, model, toolTraces } = await generateGroundedAnswerWithTools({
      systemInstruction: ASK_SYSTEM_PROMPT,
      userPrompt,
      evidence,
      schema: GeminiAskOutputSchema,
    });

    const citations = validateEvidenceReferences(data.citedEvidenceIds, validIdSet);

    return NextResponse.json({
      answer: data.answer,
      citedEvidenceIds: citations.valid,
      rejectedCitationIds: citations.rejected,
      uncertaintyNote: data.uncertaintyNote,
      followUpQuestion: data.followUpQuestion,
      toolTraces,
      model,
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
      message: "Unexpected error answering question.",
    });
  }
}
