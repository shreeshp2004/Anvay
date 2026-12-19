import type {
  ActionPlanItem,
  DatasetStats,
  Evidence,
  FirewallReport,
  Insight,
  MonthlyBucket,
  PublicStory,
} from "./types";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Deterministic short hash (FNV-1a 32-bit) usable in both browser and Node.js.
 */
export function stableHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, "0");
}

/**
 * Generate an application-controlled stable evidence ID.
 */
export function generateEvidenceId(
  source: string,
  date: string | null,
  excerpt: string,
  index: number
): string {
  const slug = source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 14);
  const digest = stableHash(`${source}|${date ?? "undated"}|${excerpt}|${index}`);
  return `EV-${(slug || "rec").toUpperCase()}-${digest.toUpperCase()}`;
}

/**
 * Normalize an explicit date string into YYYY-MM-DD, or return null if invalid/ambiguous.
 * NEVER invents a date or defaults to "today".
 */
export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match strict YYYY-MM-DD prefix (handles ISO timestamps and YYYY-MM-DD)
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return validateCalendarDate(year, month, day);
  }

  // Match ICS compact date YYYYMMDD or YYYYMMDDTHHMMSSZ
  const icsMatch = /^(\d{4})(\d{2})(\d{2})(?:T\d{6}Z?)?$/.exec(trimmed);
  if (icsMatch) {
    const year = Number(icsMatch[1]);
    const month = Number(icsMatch[2]);
    const day = Number(icsMatch[3]);
    return validateCalendarDate(year, month, day);
  }

  // Match slash YYYY/MM/DD
  const slashIsoMatch = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(trimmed);
  if (slashIsoMatch) {
    return validateCalendarDate(
      Number(slashIsoMatch[1]),
      Number(slashIsoMatch[2]),
      Number(slashIsoMatch[3])
    );
  }

  // Match unambiguous textual dates like "Jan 14, 2026" or "14 January 2026"
  const hasFourDigitYear = /\b(19|20)\d{2}\b/.test(trimmed);
  const hasMonthName =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(trimmed);
  if (hasFourDigitYear && hasMonthName) {
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      return validateCalendarDate(
        d.getFullYear(),
        d.getMonth() + 1,
        d.getDate()
      );
    }
  }

  return null;
}

function validateCalendarDate(
  year: number,
  month: number,
  day: number
): string | null {
  if (year < 1970 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Validate cited evidence IDs against the actual evidence ledger.
 * Rejects fabricated citations rather than accepting hallucinated IDs.
 */
export function validateEvidenceReferences(
  ids: string[],
  validEvidenceIds: Set<string>
): { valid: string[]; rejected: string[] } {
  const valid: string[] = [];
  const rejected: string[] = [];
  const seen = new Set<string>();

  for (const rawId of ids) {
    const id = rawId.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (validEvidenceIds.has(id)) {
      valid.push(id);
    } else {
      rejected.push(id);
    }
  }

  return { valid, rejected };
}

/**
 * Strict server-side Privacy Firewall.
 * Filters evidence, insights, and plans BEFORE sending anything to Gemini for public story generation.
 *
 * Rules:
 * 1. Only evidence where `isPrivate === false` AND id is in `approvedEvidenceIds` passes.
 * 2. An insight passes ONLY if it is accepted/revised, has >= 1 evidence reference, and EVERY supporting/contradictory ID it references is in the approved public set.
 * 3. A plan passes ONLY if ALL of its evidenceIds and insightIds are in the approved public sets.
 */
export function applyPrivacyFirewall(params: {
  evidence: Evidence[];
  approvedEvidenceIds: string[];
  insights: Insight[];
  plans: ActionPlanItem[];
}): {
  publicEvidence: Evidence[];
  publicInsights: Insight[];
  publicPlans: ActionPlanItem[];
  report: FirewallReport;
} {
  const approvedSet = new Set(params.approvedEvidenceIds);
  const blockedReasons: string[] = [];

  let privateEvidenceBlocked = 0;
  let unapprovedEvidenceBlocked = 0;
  const publicEvidence: Evidence[] = [];

  for (const record of params.evidence) {
    if (record.isPrivate) {
      privateEvidenceBlocked += 1;
      continue;
    }
    if (!approvedSet.has(record.id)) {
      unapprovedEvidenceBlocked += 1;
      continue;
    }
    publicEvidence.push(record);
  }

  if (privateEvidenceBlocked > 0) {
    blockedReasons.push(
      `Blocked ${privateEvidenceBlocked} private evidence record(s).`
    );
  }
  if (unapprovedEvidenceBlocked > 0) {
    blockedReasons.push(
      `Excluded ${unapprovedEvidenceBlocked} public evidence record(s) not explicitly approved.`
    );
  }

  const publicEvidenceIdSet = new Set(publicEvidence.map((e) => e.id));

  const publicInsights: Insight[] = [];
  let insightsBlocked = 0;

  for (const insight of params.insights) {
    if (insight.status === "rejected") {
      insightsBlocked += 1;
      continue;
    }
    const allRefs = [
      ...insight.supportingEvidenceIds,
      ...insight.contradictoryEvidenceIds,
    ];
    if (allRefs.length === 0) {
      insightsBlocked += 1;
      blockedReasons.push(
        `Blocked insight "${insight.title}" because it had no verifiable public evidence IDs.`
      );
      continue;
    }
    const touchesNonPublic = allRefs.some((id) => !publicEvidenceIdSet.has(id));
    if (touchesNonPublic) {
      insightsBlocked += 1;
      blockedReasons.push(
        `Blocked insight "${insight.title}" because it derives from private or unapproved evidence.`
      );
      continue;
    }
    publicInsights.push(insight);
  }

  const publicInsightIdSet = new Set(publicInsights.map((i) => i.id));
  const publicPlans: ActionPlanItem[] = [];
  let plansBlocked = 0;

  for (const plan of params.plans) {
    const evidenceSafe =
      plan.evidenceIds.length > 0 &&
      plan.evidenceIds.every((id) => publicEvidenceIdSet.has(id));
    const insightsSafe = plan.insightIds.every((id) =>
      publicInsightIdSet.has(id)
    );
    if (!evidenceSafe || !insightsSafe) {
      plansBlocked += 1;
      blockedReasons.push(
        `Blocked plan "${plan.goal}" because it depends on private, unapproved, or excluded references.`
      );
      continue;
    }
    publicPlans.push(plan);
  }

  return {
    publicEvidence,
    publicInsights,
    publicPlans,
    report: {
      publicEvidenceSubmitted: publicEvidence.length,
      privateEvidenceBlocked,
      unapprovedEvidenceBlocked,
      insightsUsed: publicInsights.length,
      insightsBlocked,
      plansUsed: publicPlans.length,
      plansBlocked,
      blockedReasons,
    },
  };
}

/**
 * Compute deterministic numerical statistics from the evidence ledger.
 * NEVER fabricates mood, happiness, productivity, energy, or psychological scores.
 */
export function computeDatasetStats(evidence: Evidence[]): DatasetStats {
  const categoryCounts: Record<string, number> = {};
  const monthMap = new Map<string, MonthlyBucket>();
  let datedRecords = 0;
  let undatedRecords = 0;
  let privateCount = 0;
  let publicCount = 0;
  let verifiedCount = 0;
  let totalExpenses = 0;
  let expenseRecordCount = 0;
  let minDate: string | null = null;
  let maxDate: string | null = null;

  const yearCounts = new Map<number, number>();

  for (const rec of evidence) {
    if (rec.isPrivate) privateCount += 1;
    else publicCount += 1;
    if (rec.verified) verifiedCount += 1;

    categoryCounts[rec.category] = (categoryCounts[rec.category] ?? 0) + 1;

    if (typeof rec.amount === "number" && Number.isFinite(rec.amount)) {
      totalExpenses += rec.amount;
      expenseRecordCount += 1;
    }

    if (rec.date) {
      datedRecords += 1;
      if (!minDate || rec.date < minDate) minDate = rec.date;
      if (!maxDate || rec.date > maxDate) maxDate = rec.date;

      const year = Number(rec.date.slice(0, 4));
      yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);

      const monthKey = rec.date.slice(0, 7);
      const monthIdx = Number(rec.date.slice(5, 7)) - 1;
      const existing = monthMap.get(monthKey) ?? {
        month: monthKey,
        label: MONTH_NAMES[monthIdx] ?? monthKey,
        count: 0,
        publicCount: 0,
        privateCount: 0,
        expenseTotal: 0,
        categories: {},
      };
      existing.count += 1;
      if (rec.isPrivate) existing.privateCount += 1;
      else existing.publicCount += 1;
      if (typeof rec.amount === "number" && Number.isFinite(rec.amount)) {
        existing.expenseTotal = Number(
          (existing.expenseTotal + rec.amount).toFixed(2)
        );
      }
      existing.categories[rec.category] =
        (existing.categories[rec.category] ?? 0) + 1;
      monthMap.set(monthKey, existing);
    } else {
      undatedRecords += 1;
    }
  }

  let primaryYear: number | null = null;
  let bestCount = 0;
  for (const [yr, cnt] of yearCounts.entries()) {
    if (cnt > bestCount) {
      bestCount = cnt;
      primaryYear = yr;
    }
  }

  const monthly: MonthlyBucket[] = [];
  const missingMonths: string[] = [];

  if (primaryYear !== null) {
    for (let m = 1; m <= 12; m++) {
      const monthKey = `${primaryYear}-${String(m).padStart(2, "0")}`;
      const bucket = monthMap.get(monthKey) ?? {
        month: monthKey,
        label: MONTH_NAMES[m - 1],
        count: 0,
        publicCount: 0,
        privateCount: 0,
        expenseTotal: 0,
        categories: {},
      };
      monthly.push(bucket);
      if (bucket.count === 0) {
        missingMonths.push(monthKey);
      }
    }
  }

  const lowEvidenceCategories = Object.entries(categoryCounts)
    .filter(([, count]) => count <= 2)
    .map(([category]) => category)
    .sort();

  const coveragePercent =
    primaryYear !== null
      ? Math.round(((12 - missingMonths.length) / 12) * 100)
      : 0;

  return {
    totalRecords: evidence.length,
    datedRecords,
    undatedRecords,
    privateCount,
    publicCount,
    verifiedCount,
    dateRange: { start: minDate, end: maxDate },
    year: primaryYear,
    monthly,
    categoryCounts,
    missingMonths,
    lowEvidenceCategories,
    coveragePercent,
    totalExpenses: Number(totalExpenses.toFixed(2)),
    expenseRecordCount,
  };
}

/**
 * Deterministic lookup helpers used both in UI and as Gemini function-calling tools in Ask ANVAY.
 */
export function runLedgerTool(
  evidence: Evidence[],
  toolName: string,
  args: Record<string, unknown>
): Record<string, unknown> {
  const stats = computeDatasetStats(evidence);

  switch (toolName) {
    case "get_monthly_totals": {
      const monthFilter =
        typeof args.month === "string" ? args.month.trim() : null;
      const rows = monthFilter
        ? stats.monthly.filter((m) => m.month === monthFilter)
        : stats.monthly;
      return {
        year: stats.year,
        missingMonths: stats.missingMonths,
        coveragePercent: stats.coveragePercent,
        months: rows,
      };
    }
    case "get_category_counts": {
      const categoryFilter =
        typeof args.category === "string"
          ? args.category.trim().toLowerCase()
          : null;
      const entries = Object.entries(stats.categoryCounts).filter(([k]) =>
        categoryFilter ? k.toLowerCase().includes(categoryFilter) : true
      );
      return {
        totalRecords: stats.totalRecords,
        categories: Object.fromEntries(entries),
        lowEvidenceCategories: stats.lowEvidenceCategories,
        totalExpenses: stats.totalExpenses,
        expenseRecordCount: stats.expenseRecordCount,
      };
    }
    case "get_date_range_summary": {
      return {
        dateRange: stats.dateRange,
        datedRecords: stats.datedRecords,
        undatedRecords: stats.undatedRecords,
        privateCount: stats.privateCount,
        publicCount: stats.publicCount,
        verifiedCount: stats.verifiedCount,
      };
    }
    case "lookup_evidence": {
      const query =
        typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
      const category =
        typeof args.category === "string"
          ? args.category.trim().toLowerCase()
          : "";
      const month =
        typeof args.month === "string" ? args.month.trim() : "";
      const ids = Array.isArray(args.ids)
        ? new Set(args.ids.map((x) => String(x)))
        : null;

      const matches = evidence.filter((rec) => {
        if (ids && ids.size > 0 && !ids.has(rec.id)) return false;
        if (category && rec.category.toLowerCase() !== category) return false;
        if (month && (!rec.date || !rec.date.startsWith(month))) return false;
        if (query) {
          const hay =
            `${rec.id} ${rec.source} ${rec.category} ${rec.excerpt} ${rec.observation} ${rec.contextNote ?? ""}`.toLowerCase();
          return hay.includes(query);
        }
        return true;
      });

      return {
        matchCount: matches.length,
        records: matches.slice(0, 20).map((r) => ({
          id: r.id,
          date: r.date,
          source: r.source,
          category: r.category,
          excerpt: r.excerpt,
          observation: r.observation,
          amount: r.amount,
          currency: r.currency,
        })),
      };
    }
    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

/**
 * Generate an RFC 5545 compliant .ics file for Future Architect action plan review dates and actions.
 */
export function generatePlanIcs(plans: ActionPlanItem[]): string {
  const esc = (value: string) =>
    value
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");

  const formatIcsDate = (isoDate: string) => isoDate.replace(/-/g, "");
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ANVAY//Future Architect//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  const fallbackBase = new Date();
  plans.forEach((plan, pIdx) => {
    const reviewDate =
      plan.reviewDate ??
      new Date(
        fallbackBase.getTime() +
          (plan.horizon === "30d" ? 30 : plan.horizon === "90d" ? 90 : 365) *
            86_400_000
      )
        .toISOString()
        .slice(0, 10);

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:anvay-plan-${plan.id}-${pIdx}@anvay.local`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(reviewDate)}`);
    lines.push(`SUMMARY:${esc(`ANVAY Review (${plan.horizon}): ${plan.goal}`)}`);
    const actionList = plan.weeklyActions
      .map((a) => `${a.completed ? "[x]" : "[ ]"} ${a.weekLabel}: ${a.title} (${a.cadence})`)
      .join("\\n");
    lines.push(
      `DESCRIPTION:${esc(`${plan.rationale}\\n\\nActions:\\n${actionList}\\n\\nEvidence: ${plan.evidenceIds.join(", ")}`)}`
    );
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/**
 * Format a PublicStory into clean downloadable Markdown / plain text excluding removed sections.
 */
export function formatStoryAsMarkdown(story: PublicStory): string {
  const includedSections = story.sections.filter((s) => !s.excluded);
  const lines: string[] = [
    `# ${story.title}`,
    `*${story.subtitle}*`,
    "",
    `Year: ${story.yearLabel} | Generated: ${new Date(story.generatedAt).toISOString().slice(0, 10)}`,
    "",
    story.openingNote,
    "",
  ];

  for (const section of includedSections) {
    lines.push(`## ${section.heading}`);
    lines.push(section.body);
    if (section.evidenceIds.length > 0) {
      lines.push(`*References: ${section.evidenceIds.join(", ")}*`);
    }
    lines.push("");
  }

  lines.push("## Looking Ahead");
  lines.push(story.closingCommitment);
  lines.push("");
  lines.push("---");
  lines.push(
    `Privacy Firewall Report: ${story.firewallReport.publicEvidenceSubmitted} public record(s) approved, ${story.firewallReport.privateEvidenceBlocked} private record(s) blocked, ${story.firewallReport.insightsBlocked} insight(s) blocked.`
  );
  return lines.join("\n");
}
