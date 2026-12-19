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
  checkJsonBodySize,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { PublicStory } from "@/lib/types";

const STORY_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Story Studio narrator crafting an editorial Life Wrapped presentation.
Write strictly from the explicitly approved PUBLIC evidence, public-safe insights, and public-safe plans provided below.
Include:
- yearInOneSentence: a single calm editorial sentence summarizing the approved year.
- sections: up to 8 presentation slides covering these kinds when evidence supports them:
  "year_sentence", "defining_moments", "achievements", "lessons", "unexpected_discoveries", "unfinished_chapters", "commitments", "future_letter".
- letterToFutureSelf: a grounded, thoughtful letter to the future self.
- NEVER speculate about missing months as private events or invent scores.
- Cite ONLY exact IDs from the approved public evidence list.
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

  const parsed = StoryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid story generation payload.",
    });
  }

  // Server-side Privacy Firewall blocks BOTH private and sensitive records BEFORE calling Gemini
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
        "Privacy Firewall blocked story generation because no evidence records are both marked Public and explicitly approved for sharing.",
    });
  }

  const validPublicIds = new Set(firewall.publicEvidence.map((e) => e.id));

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
      yearInOneSentence: data.yearInOneSentence,
      openingNote: data.openingNote,
      sections: data.sections.map((s, idx) => ({
        id: `STR-${stableHash(`${s.heading}|${idx}`).toUpperCase()}`,
        heading: s.heading,
        body: s.body,
        kind: s.kind,
        evidenceIds: validateEvidenceReferences(s.evidenceIds, validPublicIds).valid,
        excluded: false,
      })),
      closingCommitment: data.closingCommitment,
      letterToFutureSelf: data.letterToFutureSelf,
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
