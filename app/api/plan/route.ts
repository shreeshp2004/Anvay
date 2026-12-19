import { NextResponse } from "next/server";
import {
  normalizeDate,
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import { GeminiServiceError, generateStructured } from "@/lib/gemini";
import { GeminiPlanOutputSchema, PlanRequestSchema } from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { ActionPlanItem } from "@/lib/types";

const PLAN_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Future Architect.
Create realistic, grounded 30-day ("30d"), 90-day ("90d"), and annual ("annual") action plans derived ONLY from the provided accepted or revised insights and their evidence.
Rules:
- Generate at least one plan for each horizon ("30d", "90d", "annual").
- Cite only real insightIds and evidenceIds from the supplied input.
- Include realistic weekly actions, measurable milestones, explicit resourceConstraints, and an ISO YYYY-MM-DD reviewDate (relative to the latest evidence date or realistic horizon).
- Avoid vague platitudes; tie every goal directly to documented patterns, obstacles, or turning points.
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

  const parsed = PlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid planning request payload.",
    });
  }

  const acceptedInsights = parsed.data.insights.filter(
    (i) => i.status === "accepted" || i.status === "revised"
  );
  if (acceptedInsights.length === 0) {
    return safeErrorResponse({
      status: 400,
      code: "NO_ACCEPTED_INSIGHTS",
      message:
        "Accept or revise at least one insight in Overview or AI Courtroom before generating a Future Architect plan.",
    });
  }

  const validEvidenceIds = new Set(parsed.data.evidence.map((e) => e.id));
  const validInsightIds = new Set(acceptedInsights.map((i) => i.id));
  const latestDate =
    parsed.data.evidence
      .map((e) => e.date)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1) ?? new Date().toISOString().slice(0, 10);

  const prompt = [
    `Reference anchor date: ${latestDate}`,
    parsed.data.constraints
      ? `User Resource Constraints:\n${wrapUntrustedData("constraints", parsed.data.constraints)}`
      : "",
    `\nAccepted & Revised Insights:\n${wrapUntrustedData("insights", JSON.stringify(acceptedInsights, null, 2))}`,
    `\nRelevant Evidence Ledger:\n${wrapUntrustedData(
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
      systemInstruction: PLAN_SYSTEM_PROMPT,
      contents: prompt,
      schema: GeminiPlanOutputSchema,
      temperature: 0.3,
    });

    const plans: ActionPlanItem[] = data.plans.map((p, idx) => {
      const ev = validateEvidenceReferences(p.evidenceIds, validEvidenceIds);
      const ins = validateEvidenceReferences(p.insightIds, validInsightIds);
      return {
        id: `PLN-${p.horizon.toUpperCase()}-${stableHash(`${p.goal}|${idx}`).toUpperCase()}`,
        horizon: p.horizon,
        goal: p.goal,
        rationale: p.rationale,
        evidenceIds: ev.valid,
        insightIds: ins.valid,
        weeklyActions: p.weeklyActions.map((a, aIdx) => ({
          id: `ACT-${stableHash(`${p.goal}|${a.title}|${aIdx}`).toUpperCase()}`,
          title: a.title,
          cadence: a.cadence,
          weekLabel: a.weekLabel,
          completed: false,
        })),
        milestones: p.milestones,
        resourceConstraints: p.resourceConstraints,
        reviewDate: normalizeDate(p.reviewDate),
      };
    });

    return NextResponse.json({ plans, model });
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
      message: "Unexpected error generating action plan.",
    });
  }
}
