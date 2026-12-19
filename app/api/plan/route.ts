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
  checkJsonBodySize,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type {
  ActionPlanItem,
  QuarterMilestone,
  StrategicPriority,
} from "@/lib/types";

const PLAN_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Future Architect.
Convert accepted or revised annual insights into a realistic, evidence-grounded next-year blueprint containing:
1. priorities: exactly 3 ranked Strategic Priorities explaining their connection to actual annual evidence.
2. quarters: Q1, Q2, Q3, Q4 roadmap milestones with theme, deliverables, and evidenceIds.
3. plans: at least one plan for "30d", "90d", and "annual" horizons containing weeklyActions, monthlyActions, weeklyHabits, successIndicators, obstacles, contingencyPlans, resourceConstraints, milestones, and ISO YYYY-MM-DD reviewDate.

Cite ONLY exact insightIds and evidenceIds from the supplied input.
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

    const priorities: StrategicPriority[] = (data.priorities ?? []).map((pr, idx) => ({
      id: `PRI-${stableHash(`${pr.title}|${idx}`).toUpperCase()}`,
      rank: pr.rank || idx + 1,
      title: pr.title,
      summary: pr.summary,
      rationale: pr.rationale,
      evidenceIds: validateEvidenceReferences(pr.evidenceIds, validEvidenceIds).valid,
      quarterFocus: pr.quarterFocus,
      status: "pending",
    }));

    const quarters: QuarterMilestone[] = (data.quarters ?? []).map((q) => ({
      quarter: q.quarter,
      theme: q.theme,
      deliverables: q.deliverables,
      evidenceIds: validateEvidenceReferences(q.evidenceIds, validEvidenceIds).valid,
    }));

    const plans: ActionPlanItem[] = data.plans.map((p, idx) => ({
      id: `PLN-${p.horizon.toUpperCase()}-${stableHash(`${p.goal}|${idx}`).toUpperCase()}`,
      horizon: p.horizon,
      goal: p.goal,
      rationale: p.rationale,
      evidenceIds: validateEvidenceReferences(p.evidenceIds, validEvidenceIds).valid,
      insightIds: validateEvidenceReferences(p.insightIds, validInsightIds).valid,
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
      monthlyActions: p.monthlyActions ?? [],
      weeklyHabits: p.weeklyHabits ?? [],
      successIndicators: p.successIndicators ?? [],
      obstacles: p.obstacles ?? [],
      contingencyPlans: p.contingencyPlans ?? [],
    }));

    return NextResponse.json({ priorities, quarters, plans, model });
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
