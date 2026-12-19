import { NextResponse } from "next/server";
import {
  applyPrivacyFirewall,
  stableHash,
  validateEvidenceReferences,
} from "@/lib/evidence-utils";
import { GeminiServiceError, generateStructured } from "@/lib/gemini";
import { GeminiStoryOutputSchema, StoryRequestSchema } from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { PublicStory } from "@/lib/types";

const STORY_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Story Studio narrator.
Write a compelling, grounded, privacy-safe public year-in-review narrative using ONLY the explicitly approved public evidence, public-safe insights, and public-safe plans provided below.
Rules:
- Never speculate about gaps or missing months as secret/private events.
- Do not fabricate scores, metrics, or unverified achievements.
- Cite only exact evidence IDs present in the approved public evidence list.
- Include meaningful milestones, lessons, achievements, and future commitments.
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

  const parsed = StoryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid story generation payload.",
    });
  }

  // CRITICAL: Enforce Privacy Firewall on the server BEFORE building any Gemini prompt.
  const firewall = applyPrivacyFirewall({
    evidence: parsed.data.evidence,
    approvedEvidenceIds: parsed.data.approvedEvidenceIds,
    insights: parsed.data.insights,
    plans: parsed.data.plans,
  });

  if (firewall.publicEvidence.length === 0) {
    return safeErrorResponse({
      status: 400,
      code: "NO_PUBLIC_EVIDENCE",
      message:
        "Privacy Firewall blocked story generation because no evidence records are both marked public and explicitly approved for sharing.",
    });
  }

  const validPublicIds = new Set(firewall.publicEvidence.map((e) => e.id));

  // Only firewall-cleared public objects are serialized into the Gemini prompt.
  const prompt = [
    `Narrative tone: ${parsed.data.tone}`,
    `Approved Public Evidence (${firewall.publicEvidence.length} records):`,
    wrapUntrustedData(
      "approved_public_evidence",
      JSON.stringify(
        firewall.publicEvidence.map((e) => ({
          id: e.id,
          date: e.date,
          category: e.category,
          excerpt: e.excerpt,
          observation: e.observation,
        })),
        null,
        2
      )
    ),
    firewall.publicInsights.length > 0
      ? `\nPublic-Safe Insights (${firewall.publicInsights.length}):\n${wrapUntrustedData(
          "public_insights",
          JSON.stringify(
            firewall.publicInsights.map((i) => ({
              id: i.id,
              title: i.title,
              conclusion: i.conclusion,
              confidence: i.confidence,
              supportingEvidenceIds: i.supportingEvidenceIds,
            })),
            null,
            2
          )
        )}`
      : "",
    firewall.publicPlans.length > 0
      ? `\nPublic-Safe Future Commitments (${firewall.publicPlans.length}):\n${wrapUntrustedData(
          "public_plans",
          JSON.stringify(
            firewall.publicPlans.map((p) => ({
              horizon: p.horizon,
              goal: p.goal,
              milestones: p.milestones,
              evidenceIds: p.evidenceIds,
            })),
            null,
            2
          )
        )}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, model } = await generateStructured({
      systemInstruction: STORY_SYSTEM_PROMPT,
      contents: prompt,
      schema: GeminiStoryOutputSchema,
      temperature: 0.4,
    });

    const story: PublicStory = {
      title: data.title,
      subtitle: data.subtitle,
      yearLabel: data.yearLabel,
      openingNote: data.openingNote,
      sections: data.sections.map((s, idx) => ({
        id: `STR-${stableHash(`${s.heading}|${idx}`).toUpperCase()}`,
        heading: s.heading,
        body: s.body,
        kind: s.kind,
        evidenceIds: validateEvidenceReferences(s.evidenceIds, validPublicIds)
          .valid,
        excluded: false,
      })),
      closingCommitment: data.closingCommitment,
      generatedAt: new Date().toISOString(),
      firewallReport: firewall.report,
    };

    return NextResponse.json({ story, model });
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
      message: "Unexpected error generating public story.",
    });
  }
}
