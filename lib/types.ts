export type EvidenceSourceType =
  | "csv"
  | "json"
  | "txt"
  | "ics"
  | "pdf"
  | "image"
  | "audio"
  | "journal"
  | "reflection";

export interface Evidence {
  id: string;
  source: string;
  date: string | null;
  category: string;
  excerpt: string;
  observation: string;
  isPrivate: boolean;
  verified: boolean;
  /** Optional metadata extracted deterministically from structured inputs */
  sourceType?: EvidenceSourceType;
  amount?: number;
  currency?: string;
  contextNote?: string;
  isSynthetic?: boolean;
  createdAt?: string;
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

export interface InsightRevision {
  timestamp: string;
  previousTitle: string;
  previousConclusion: string;
  previousConfidence: InsightConfidence;
  previousStatus: InsightStatus;
  verdict: CourtroomVerdictType | "manual_update";
  reason: string;
  changedFields: string[];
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
  outcomeEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  alignment: IntentionAlignment;
  assessment: string;
  unknownFactors: string[];
}

export interface MissingChapterQuestion {
  id: string;
  focusArea: string;
  monthOrCategory: string;
  question: string;
  rationale: string;
  answeredEvidenceId?: string;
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
  challengeReason: string;
  additionalEvidenceText?: string;
  verdict: CourtroomVerdictType;
  rationale: string;
  revisedTitle: string | null;
  revisedConclusion: string | null;
  revisedConfidence: InsightConfidence | null;
  supportingEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  rejectedCitationIds: string[];
  whatChanged: string[];
}

export type PlanHorizon = "30d" | "90d" | "annual";

export interface PlanAction {
  id: string;
  title: string;
  cadence: string;
  weekLabel: string;
  completed: boolean;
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

export interface StorySection {
  id: string;
  heading: string;
  body: string;
  kind: "milestone" | "lesson" | "achievement" | "commitment" | "reflection";
  evidenceIds: string[];
  excluded?: boolean;
}

export interface FirewallReport {
  publicEvidenceSubmitted: number;
  privateEvidenceBlocked: number;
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
  openingNote: string;
  sections: StorySection[];
  closingCommitment: string;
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
  expenseTotal: number;
  categories: Record<string, number>;
}

export interface DatasetStats {
  totalRecords: number;
  datedRecords: number;
  undatedRecords: number;
  privateCount: number;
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

export interface AnalysisSummary {
  analyzedAt: string;
  model: string;
  evidenceCount: number;
  rejectedCitationsCount: number;
  dataGaps: string[];
}

export interface WorkspaceState {
  evidence: Evidence[];
  insights: Insight[];
  intentions: IntentionComparison[];
  missingQuestions: MissingChapterQuestion[];
  courtroomRecords: CourtroomRecord[];
  plans: ActionPlanItem[];
  scenarios: AlternateScenario[];
  story: PublicStory | null;
  chatMessages: ChatMessage[];
  analysisSummary: AnalysisSummary | null;
  consentConfirmed: boolean;
  consentTimestamp: string | null;
  demoLoaded: boolean;
}

export type NavSection =
  | "overview"
  | "vault"
  | "timeline"
  | "courtroom"
  | "ask"
  | "future"
  | "story";
