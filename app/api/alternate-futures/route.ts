import { NextResponse } from "next/server";
import {
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import { GeminiServiceError, generateStructured } from "@/lib/gemini";
import {
  AlternateFuturesRequestSchema,
  GeminiAlternateFuturesOutputSchema,
} from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkJsonBodySize,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { AlternateScenario } from "@/lib/types";

const SCENARIO_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Alternate Futures Scenario Explorer.
Generate 2 to 3 grounded, hypothetical "what if" scenarios based ONLY on the user's selected habit/commitment changes and documented evidence.
CRITICAL:
- NEVER present hypothetical outcomes as certain predictions, guarantees, or probabilities.
- Explicitly list key assumptions, realistic tradeoffs, limitations, and an uncertaintyNote for every scenario.
- Cite only real evidenceIds from the supplied ledger.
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

  const parsed = AlternateFuturesRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid alternate futures payload.",
    });
  }

  const validEvidenceIds = new Set(parsed.data.evidence.map((e) => e.id));

  const prompt = [
    `Selected Habit / Commitment Changes:`,
    wrapUntrustedData("selected_habits", JSON.stringify(parsed.data.selectedHabits, null, 2)),
    parsed.data.constraints
      ? `\nConstraints:\n${wrapUntrustedData("constraints", parsed.data.constraints)}`
      : "",
    `\nEvidence Ledger:\n${wrapUntrustedData(
      "evidence",
      JSON.stringify(
        parsed.data.evidence.map((e) => ({
          id: e.id,
          date: e.date,
          category: e.category,
          observation: e.observation,
        })),
        null,
        2
      )
    )}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, model } = await generateStructured({
      systemInstruction: SCENARIO_SYSTEM_PROMPT,
      contents: prompt,
      schema: GeminiAlternateFuturesOutputSchema,
      temperature: 0.4,
    });

    const scenarios: AlternateScenario[] = data.scenarios.map((s, idx) => {
      const ev = validateEvidenceReferences(s.evidenceIds, validEvidenceIds);
      return {
        id: `SCN-${stableHash(`${s.title}|${idx}|${Date.now()}`).toUpperCase()}`,
        title: s.title,
        changedHabits: s.changedHabits,
        assumptions: s.assumptions,
        plausiblePaths: s.plausiblePaths,
        tradeoffs: s.tradeoffs,
        limitations: s.limitations,
        uncertaintyNote: s.uncertaintyNote,
        evidenceIds: ev.valid,
        isPrediction: false,
        createdAt: new Date().toISOString(),
      };
    });

    return NextResponse.json({ scenarios, model });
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
      message: "Unexpected error exploring alternate futures.",
    });
  }
}
