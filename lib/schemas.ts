import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const PrivacyLevelSchema = z.enum(["public", "private", "sensitive"]);

export const EvidenceSourceTypeSchema = z.enum([
  "csv",
  "json",
  "txt",
  "ics",
  "pdf",
  "image",
  "audio",
  "journal",
  "activity",
  "retrospective",
  "reflection",
]);

export const EvidenceSchema = z.object({
  id: z.string().min(1).max(120),
  source: z.string().min(1).max(200),
  date: z.string().regex(isoDateRegex).nullable(),
  category: z.string().min(1).max(80),
  excerpt: z.string().min(1).max(4000),
  observation: z.string().min(1).max(2000),
  isPrivate: z.boolean(),
  privacy: PrivacyLevelSchema.optional(),
  verified: z.boolean(),
  sourceType: EvidenceSourceTypeSchema.optional(),
  amount: z.number().finite().optional(),
  currency: z.string().max(12).optional(),
  contextNote: z.string().max(2000).optional(),
  isSynthetic: z.boolean().optional(),
  createdAt: z.string().max(64).optional(),
  fingerprint: z.string().max(64).optional(),
});

export const InsightConfidenceSchema = z.enum(["strong", "moderate", "weak"]);
export const InsightStatusSchema = z.enum([
  "pending",
  "accepted",
  "revised",
  "rejected",
]);
export const InsightKindSchema = z.enum([
  "pattern",
  "achievement",
  "obstacle",
  "turning_point",
  "contradiction",
  "blind_spot",
]);

export const ChallengeModeSchema = z.enum([
  "disagree",
  "context",
  "counter_evidence",
  "alternative",
  "reconsider",
]);

export const InsightRevisionSchema = z.object({
  timestamp: z.string(),
  previousTitle: z.string(),
  previousConclusion: z.string(),
  previousConfidence: InsightConfidenceSchema,
  previousStatus: InsightStatusSchema,
  verdict: z.enum([
    "supported",
    "revised",
    "rejected",
    "insufficient_evidence",
    "manual_update",
  ]),
  challengeMode: ChallengeModeSchema.optional(),
  reason: z.string(),
  changedFields: z.array(z.string()),
  explanation: z.string().optional(),
});

export const InsightSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(240),
  conclusion: z.string().min(1).max(2000),
  supportingEvidenceIds: z.array(z.string()).max(100),
  contradictoryEvidenceIds: z.array(z.string()).max(100),
  confidence: InsightConfidenceSchema,
  alternativeExplanations: z.array(z.string().max(600)).max(12),
  limitations: z.array(z.string().max(600)).max(12),
  status: InsightStatusSchema,
  version: z.string().max(24).optional(),
  kind: InsightKindSchema.optional(),
  explanation: z.string().max(2000).optional(),
  epistemicNote: z.string().max(600).optional(),
  rejectedCitationIds: z.array(z.string()).optional(),
  revisionHistory: z.array(InsightRevisionSchema).optional(),
});

export const PlanActionSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(400),
  cadence: z.string().min(1).max(120),
  weekLabel: z.string().min(1).max(120),
  completed: z.boolean(),
});

export const ActionPlanItemSchema = z.object({
  id: z.string().min(1).max(120),
  horizon: z.enum(["30d", "90d", "annual"]),
  goal: z.string().min(1).max(400),
  rationale: z.string().min(1).max(1200),
  evidenceIds: z.array(z.string()).max(100),
  insightIds: z.array(z.string()).max(50),
  weeklyActions: z.array(PlanActionSchema).max(30),
  milestones: z.array(z.string().max(400)).max(20),
  resourceConstraints: z.array(z.string().max(400)).max(20),
  reviewDate: z.string().regex(isoDateRegex).nullable(),
  monthlyActions: z.array(z.string()).optional(),
  weeklyHabits: z.array(z.string()).optional(),
  successIndicators: z.array(z.string()).optional(),
  obstacles: z.array(z.string()).optional(),
  contingencyPlans: z.array(z.string()).optional(),
});

// ---- Gemini Structured Output Schemas ----

export const GeminiExtractionOutputSchema = z.object({
  records: z
    .array(
      z.object({
        date: z.string().nullable(),
        category: z.string(),
        excerpt: z.string(),
        observation: z.string(),
        amount: z.number().nullable().optional(),
        currency: z.string().nullable().optional(),
      })
    )
    .max(60),
  warnings: z.array(z.string()).max(20).optional(),
});

export const GeminiAnalysisOutputSchema = z.object({
  yearInOneLine: z.string().max(300).optional(),
  insights: z
    .array(
      z.object({
        title: z.string().min(1).max(180),
        kind: InsightKindSchema,
        conclusion: z.string().min(1).max(1000),
        explanation: z.string().min(1).max(1200),
        supportingEvidenceIds: z.array(z.string()).min(1).max(30),
        contradictoryEvidenceIds: z.array(z.string()).max(30),
        confidence: InsightConfidenceSchema,
        alternativeExplanations: z.array(z.string().min(1)).min(1).max(6),
        limitations: z.array(z.string().min(1)).min(1).max(6),
        epistemicNote: z.string().min(1).max(400),
      })
    )
    .min(1)
    .max(16),
  turningPoints: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        date: z.string().nullable(),
        title: z.string().min(1).max(180),
        summary: z.string().min(1).max(600),
        impact: z.string().min(1).max(400),
        kind: z.enum([
          "milestone",
          "behavior_shift",
          "decision",
          "pattern",
          "setback",
        ]),
        evidenceIds: z.array(z.string()).max(20),
        confidence: InsightConfidenceSchema,
      })
    )
    .max(12)
    .optional(),
  butterflyConnections: z
    .array(
      z.object({
        fromEventId: z.string().min(1).max(80),
        toEventId: z.string().min(1).max(80),
        relationshipType: z.enum([
          "correlation",
          "plausible_influence",
          "documented_causation",
        ]),
        explanation: z.string().min(1).max(500),
        uncertaintyNote: z.string().min(1).max(400),
        evidenceIds: z.array(z.string()).max(20),
      })
    )
    .max(12)
    .optional(),
  blindSpots: z
    .array(
      z.object({
        kind: z.enum([
          "missing_data",
          "underrepresented",
          "inconsistency",
          "unresolved_goal",
          "insufficient_evidence",
        ]),
        title: z.string().min(1).max(180),
        summary: z.string().min(1).max(500),
        whyItMatters: z.string().min(1).max(500),
        question: z.string().min(1).max(400),
        monthOrCategory: z.string().min(1).max(100),
        evidenceIds: z.array(z.string()).max(20),
      })
    )
    .max(10)
    .optional(),
  intentions: z
    .array(
      z.object({
        goal: z.string().min(1).max(300),
        sourceEvidenceIds: z.array(z.string()).max(20),
        documentedActions: z.array(z.string()).max(8).optional(),
        outcomeEvidenceIds: z.array(z.string()).max(20),
        contradictoryEvidenceIds: z.array(z.string()).max(20),
        alignment: z.enum(["aligned", "partial", "conflicting", "unknown"]),
        assessment: z.string().min(1).max(800),
        unknownFactors: z.array(z.string()).max(8),
        suggestedNextSteps: z.array(z.string()).max(6).optional(),
      })
    )
    .max(12),
  missingQuestions: z
    .array(
      z.object({
        focusArea: z.string().min(1).max(140),
        monthOrCategory: z.string().min(1).max(100),
        question: z.string().min(1).max(400),
        rationale: z.string().min(1).max(400),
      })
    )
    .max(10),
  dataGaps: z.array(z.string()).max(15),
});

export const GeminiCourtroomOutputSchema = z.object({
  verdict: z.enum([
    "supported",
    "revised",
    "rejected",
    "insufficient_evidence",
  ]),
  rationale: z.string().min(1).max(1500),
  revisedTitle: z.string().nullable(),
  revisedConclusion: z.string().nullable(),
  revisedConfidence: InsightConfidenceSchema.nullable(),
  supportingEvidenceIds: z.array(z.string()).max(30),
  contradictoryEvidenceIds: z.array(z.string()).max(30),
  whatChanged: z.array(z.string()).max(10),
});

export const GeminiAskOutputSchema = z.object({
  answer: z.string().min(1).max(2500),
  citedEvidenceIds: z.array(z.string()).max(30),
  uncertaintyNote: z.string().max(600),
  followUpQuestion: z.string().max(400).nullable(),
});

export const GeminiPlanOutputSchema = z.object({
  priorities: z
    .array(
      z.object({
        rank: z.number(),
        title: z.string().min(1).max(160),
        summary: z.string().min(1).max(400),
        rationale: z.string().min(1).max(800),
        evidenceIds: z.array(z.string()).max(20),
        quarterFocus: z.string().min(1).max(60),
      })
    )
    .max(5)
    .optional(),
  quarters: z
    .array(
      z.object({
        quarter: z.enum(["Q1", "Q2", "Q3", "Q4"]),
        theme: z.string().min(1).max(120),
        deliverables: z.array(z.string()).max(8),
        evidenceIds: z.array(z.string()).max(15),
      })
    )
    .max(4)
    .optional(),
  plans: z
    .array(
      z.object({
        horizon: z.enum(["30d", "90d", "annual"]),
        goal: z.string().min(1).max(300),
        rationale: z.string().min(1).max(1000),
        evidenceIds: z.array(z.string()).max(30),
        insightIds: z.array(z.string()).max(20),
        weeklyActions: z
          .array(
            z.object({
              title: z.string().min(1).max(260),
              cadence: z.string().min(1).max(100),
              weekLabel: z.string().min(1).max(80),
            })
          )
          .min(1)
          .max(10),
        milestones: z.array(z.string().min(1).max(300)).min(1).max(8),
        resourceConstraints: z.array(z.string().min(1).max(300)).min(1).max(6),
        reviewDate: z.string().nullable(),
        monthlyActions: z.array(z.string()).max(8).optional(),
        weeklyHabits: z.array(z.string()).max(8).optional(),
        successIndicators: z.array(z.string()).max(8).optional(),
        obstacles: z.array(z.string()).max(6).optional(),
        contingencyPlans: z.array(z.string()).max(6).optional(),
      })
    )
    .min(1)
    .max(9),
});

export const GeminiAlternateFuturesOutputSchema = z.object({
  scenarios: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        changedHabits: z.array(z.string()).min(1).max(10),
        assumptions: z.array(z.string()).min(1).max(10),
        plausiblePaths: z.array(z.string()).min(1).max(10),
        tradeoffs: z.array(z.string()).min(1).max(10),
        limitations: z.array(z.string()).min(1).max(10),
        uncertaintyNote: z.string().min(1).max(600),
        evidenceIds: z.array(z.string()).max(20),
      })
    )
    .min(1)
    .max(4),
});

export const GeminiStoryOutputSchema = z.object({
  title: z.string().min(1).max(180),
  subtitle: z.string().min(1).max(260),
  yearLabel: z.string().min(1).max(40),
  yearInOneSentence: z.string().max(400).optional(),
  openingNote: z.string().min(1).max(1000),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(160),
        body: z.string().min(1).max(1600),
        kind: z.enum([
          "year_sentence",
          "defining_moments",
          "achievements",
          "lessons",
          "unexpected_discoveries",
          "unfinished_chapters",
          "commitments",
          "future_letter",
          "milestone",
          "lesson",
          "achievement",
          "commitment",
          "reflection",
        ]),
        evidenceIds: z.array(z.string()).max(20),
      })
    )
    .min(1)
    .max(12),
  closingCommitment: z.string().min(1).max(800),
  letterToFutureSelf: z.string().max(1800).optional(),
});

// ---- API Request Schemas ----

export const AnalyzeRequestSchema = z.object({
  evidence: z.array(EvidenceSchema).min(1).max(500),
  consentConfirmed: z.literal(true),
  sensitiveConsentConfirmed: z.boolean().optional(),
  focusNote: z.string().max(1000).optional(),
});

export const CourtroomRequestSchema = z.object({
  insight: InsightSchema,
  evidence: z.array(EvidenceSchema).min(1).max(500),
  challengeMode: ChallengeModeSchema.optional(),
  challengeReason: z.string().min(5).max(2000),
  additionalEvidenceText: z.string().max(4000).optional(),
  additionalEvidenceDate: z.string().regex(isoDateRegex).nullable().optional(),
  consentConfirmed: z.literal(true),
});

export const AskRequestSchema = z.object({
  question: z.string().min(2).max(2000),
  evidence: z.array(EvidenceSchema).min(1).max(500),
  insights: z.array(InsightSchema).max(100).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(3000),
      })
    )
    .max(20)
    .optional(),
  consentConfirmed: z.literal(true),
});

export const PlanRequestSchema = z.object({
  evidence: z.array(EvidenceSchema).min(1).max(500),
  insights: z.array(InsightSchema).min(1).max(100),
  constraints: z.string().max(1500).optional(),
  consentConfirmed: z.literal(true),
});

export const AlternateFuturesRequestSchema = z.object({
  evidence: z.array(EvidenceSchema).min(1).max(500),
  insights: z.array(InsightSchema).max(100).optional(),
  selectedHabits: z.array(z.string().min(2).max(300)).min(1).max(10),
  constraints: z.string().max(1500).optional(),
  consentConfirmed: z.literal(true),
});

export const StoryRequestSchema = z.object({
  evidence: z.array(EvidenceSchema).max(500),
  approvedEvidenceIds: z.array(z.string()).max(500),
  insights: z.array(InsightSchema).max(100),
  plans: z.array(ActionPlanItemSchema).max(50),
  tone: z.enum(["editorial", "concise", "reflective"]).default("editorial"),
  consentConfirmed: z.literal(true),
});

/**
 * Convert a Zod v4 schema into a clean JSON Schema object accepted by Gemini responseJsonSchema.
 * Strips bounds (minLength/maxLength/minItems/maxItems) so Gemini's constrained decoder never
 * hits "schema produces a constraint that has too many states". All bounds are still enforced
 * strictly by Zod after Gemini responds.
 */
export function toGeminiJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<
    string,
    unknown
  >;
  const stripKeys = new Set([
    "$schema",
    "additionalProperties",
    "minLength",
    "maxLength",
    "minItems",
    "maxItems",
    "minimum",
    "maximum",
    "pattern",
  ]);
  const stripMeta = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      return node.map(stripMeta);
    }
    if (node && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (stripKeys.has(k)) continue;
        out[k] = stripMeta(v);
      }
      return out;
    }
    return node;
  };
  return stripMeta(raw) as Record<string, unknown>;
}
