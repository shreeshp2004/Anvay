export type PrivacyLevel = "public" | "private" | "sensitive";

export type EvidenceSourceType =
  | "csv"
  | "json"
  | "txt"
  | "ics"
  | "pdf"
  | "image"
  | "audio"
  | "journal"
  | "activity"
  | "retrospective"
  | "reflection";

export interface Evidence {
  id: string;
  source: string;
  date: string | null;
  category: string;
  excerpt: string;
  observation: string;
  /** Kept in sync with `privacy !== "public"` for compatibility */
  isPrivate: boolean;
  /** Three-tier privacy classification: public | private | sensitive */
  privacy?: PrivacyLevel;
  verified: boolean;
  sourceType?: EvidenceSourceType;
  amount?: number;
  currency?: string;
  contextNote?: string;
  isSynthetic?: boolean;
  createdAt?: string;
  fingerprint?: string;
}

export type InsightConfidence = "strong" | "moderate" | "weak";
export type InsightStatus = "pending" | "accepted" | "revised" | "rejected";
export type InsightKind =
  | "pattern"
  | "achievement"
  | "obstacle"
  | "turning_point"
  | "contradiction"
  | "blind_spot";

export type ChallengeMode =
  | "disagree"
  | "context"
  | "counter_evidence"
  | "alternative"
  | "reconsider";

export interface InsightRevision {
  timestamp: string;
  previousTitle: string;
  previousConclusion: string;
  previousConfidence: InsightConfidence;
  previousStatus: InsightStatus;
  verdict: CourtroomVerdictType | "manual_update";
  challengeMode?: ChallengeMode;
  reason: string;
  changedFields: string[];
  explanation?: string;
}

export interface Insight {
  id: string;
  title: string;
  conclusion: string;
  supportingEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  confidence: InsightConfidence;
  alternativeExplanations: string[];
  limitations: string[];
  status: InsightStatus;
  version?: string;
  kind?: InsightKind;
  explanation?: string;
  epistemicNote?: string;
  rejectedCitationIds?: string[];
  revisionHistory?: InsightRevision[];
}

export type IntentionAlignment = "aligned" | "partial" | "conflicting" | "unknown";

export interface IntentionComparison {
  id: string;
  goal: string;
  sourceEvidenceIds: string[];
  documentedActions?: string[];
  outcomeEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  alignment: IntentionAlignment;
  assessment: string;
  unknownFactors: string[];
  suggestedNextSteps?: string[];
}

export type BlindSpotKind =
  | "missing_data"
  | "underrepresented"
  | "inconsistency"
  | "unresolved_goal"
  | "insufficient_evidence";

export interface BlindSpotItem {
  id: string;
  kind: BlindSpotKind;
  title: string;
  summary: string;
  whyItMatters: string;
  question: string;
  monthOrCategory: string;
  evidenceIds: string[];
  answeredEvidenceId?: string;
}

export interface MissingChapterQuestion {
  id: string;
  focusArea: string;
  monthOrCategory: string;
  question: string;
  rationale: string;
  answeredEvidenceId?: string;
}

export type TurningPointKind =
  | "milestone"
  | "behavior_shift"
  | "decision"
  | "pattern"
  | "setback";

export interface TurningPoint {
  id: string;
  date: string | null;
  title: string;
  summary: string;
  impact: string;
  kind: TurningPointKind;
  evidenceIds: string[];
  confidence: InsightConfidence;
}

export type ButterflyRelation =
  | "correlation"
  | "plausible_influence"
  | "documented_causation";

export interface ButterflyConnection {
  id: string;
  fromEventId: string;
  toEventId: string;
  relationshipType: ButterflyRelation;
  explanation: string;
  uncertaintyNote: string;
  evidenceIds: string[];
}

export type CourtroomVerdictType =
  | "supported"
  | "revised"
  | "rejected"
  | "insufficient_evidence";

export interface CourtroomRecord {
  id: string;
  insightId: string;
  timestamp: string;
  challengeMode?: ChallengeMode;
  challengeReason: string;
  additionalEvidenceText?: string;
  verdict: CourtroomVerdictType;
  rationale: string;
  originalTitle?: string;
  originalConclusion?: string;
  revisedTitle: string | null;
  revisedConclusion: string | null;
  revisedConfidence: InsightConfidence | null;
  supportingEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  rejectedCitationIds: string[];
  whatChanged: string[];
}

export type PlanHorizon = "30d" | "90d" | "annual";
export type PriorityStatus = "pending" | "accepted" | "rejected";

export interface PlanAction {
  id: string;
  title: string;
  cadence: string;
  weekLabel: string;
  completed: boolean;
}

export interface StrategicPriority {
  id: string;
  rank: number;
  title: string;
  summary: string;
  rationale: string;
  evidenceIds: string[];
  quarterFocus: string;
  status: PriorityStatus;
}

export interface QuarterMilestone {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  theme: string;
  deliverables: string[];
  evidenceIds: string[];
}

export interface ActionPlanItem {
  id: string;
  horizon: PlanHorizon;
  goal: string;
  rationale: string;
  evidenceIds: string[];
  insightIds: string[];
  weeklyActions: PlanAction[];
  milestones: string[];
  resourceConstraints: string[];
  reviewDate: string | null;
  monthlyActions?: string[];
  weeklyHabits?: string[];
  successIndicators?: string[];
  obstacles?: string[];
  contingencyPlans?: string[];
}

export interface FutureBlueprint {
  priorities: StrategicPriority[];
  quarters: QuarterMilestone[];
  plans: ActionPlanItem[];
}

export interface AlternateScenario {
  id: string;
  title: string;
  changedHabits: string[];
  assumptions: string[];
  plausiblePaths: string[];
  tradeoffs: string[];
  limitations: string[];
  uncertaintyNote: string;
  evidenceIds: string[];
  isPrediction: false;
  createdAt: string;
}

export type StorySlideKind =
  | "year_sentence"
  | "defining_moments"
  | "achievements"
  | "lessons"
  | "unexpected_discoveries"
  | "unfinished_chapters"
  | "commitments"
  | "future_letter"
  | "milestone"
  | "lesson"
  | "achievement"
  | "commitment"
  | "reflection";

export interface StorySection {
  id: string;
  heading: string;
  body: string;
  kind: StorySlideKind;
  evidenceIds: string[];
  excluded?: boolean;
}

export interface FirewallReport {
  publicEvidenceSubmitted: number;
  privateEvidenceBlocked: number;
  sensitiveEvidenceBlocked: number;
  unapprovedEvidenceBlocked: number;
  insightsUsed: number;
  insightsBlocked: number;
  plansUsed: number;
  plansBlocked: number;
  blockedReasons: string[];
}

export interface PublicStory {
  title: string;
  subtitle: string;
  yearLabel: string;
  yearInOneSentence?: string;
  openingNote: string;
  sections: StorySection[];
  closingCommitment: string;
  letterToFutureSelf?: string;
  generatedAt: string;
  firewallReport: FirewallReport;
}

export interface ToolCallTrace {
  name: string;
  args: Record<string, unknown>;
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citedEvidenceIds?: string[];
  rejectedCitationIds?: string[];
  uncertaintyNote?: string;
  followUpQuestion?: string | null;
  toolTraces?: ToolCallTrace[];
  timestamp: string;
}

export interface IngestionFileReport {
  fileName: string;
  status: "success" | "partial" | "error";
  recordsExtracted: number;
  duplicatesSkipped?: number;
  usedAi: boolean;
  error?: string;
  warnings?: string[];
}

export interface MonthlyBucket {
  month: string; // YYYY-MM
  label: string; // Jan, Feb, ...
  count: number;
  publicCount: number;
  privateCount: number;
  sensitiveCount: number;
  expenseTotal: number;
  categories: Record<string, number>;
}

export interface DatasetStats {
  totalRecords: number;
  datedRecords: number;
  undatedRecords: number;
  privateCount: number;
  sensitiveCount: number;
  publicCount: number;
  verifiedCount: number;
  dateRange: { start: string | null; end: string | null };
  year: number | null;
  monthly: MonthlyBucket[];
  categoryCounts: Record<string, number>;
  missingMonths: string[];
  lowEvidenceCategories: string[];
  coveragePercent: number;
  totalExpenses: number;
  expenseRecordCount: number;
}

export type LifeDimensionKey =
  | "Productivity"
  | "Learning"
  | "Relationships"
  | "Finances"
  | "Personal Growth"
  | "Well-being";

export interface LifeDimensionStat {
  dimension: LifeDimensionKey;
  count: number;
  /** Relative evidence density 0-100 scaled to highest dimension; 0 if no records. NOT a subjective score. */
  densityPercent: number;
  sharePercent: number;
  sufficient: boolean;
  categoriesMatched: string[];
  evidenceIds: string[];
}

export interface AnalysisSummary {
  analyzedAt: string;
  model: string;
  evidenceCount: number;
  rejectedCitationsCount: number;
  yearInOneLine?: string;
  dataGaps: string[];
}

export interface WorkspaceState {
  evidence: Evidence[];
  insights: Insight[];
  intentions: IntentionComparison[];
  turningPoints: TurningPoint[];
  butterflyConnections: ButterflyConnection[];
  blindSpots: BlindSpotItem[];
  missingQuestions: MissingChapterQuestion[];
  courtroomRecords: CourtroomRecord[];
  plans: ActionPlanItem[];
  strategicPriorities: StrategicPriority[];
  quarterMilestones: QuarterMilestone[];
  scenarios: AlternateScenario[];
  story: PublicStory | null;
  chatMessages: ChatMessage[];
  analysisSummary: AnalysisSummary | null;
  consentConfirmed: boolean;
  sensitiveConsentConfirmed: boolean;
  consentTimestamp: string | null;
  demoLoaded: boolean;
  theme: "light" | "dark";
}

export type NavSection =
  | "overview"
  | "vault"
  | "fingerprint"
  | "turning-points"
  | "courtroom"
  | "blind-spots"
  | "butterfly"
  | "ask"
  | "future"
  | "story";
