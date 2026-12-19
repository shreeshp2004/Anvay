import type {
  ActionPlanItem,
  DatasetStats,
  Evidence,
  FirewallReport,
  Insight,
  LifeDimensionKey,
  LifeDimensionStat,
  MonthlyBucket,
  PrivacyLevel,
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
 * Neutralize CSV formula injection (Excel/Sheets DDE/formula execution) on exported cells.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Normalize record privacy level, staying 100% compatible with legacy `isPrivate: boolean`.
 */
export function getPrivacyLevel(record: Pick<Evidence, "isPrivate" | "privacy">): PrivacyLevel {
  if (record.privacy === "public" || record.privacy === "private" || record.privacy === "sensitive") {
    return record.privacy;
  }
  return record.isPrivate ? "private" : "public";
}

/**
 * Generate a deduplication fingerprint based on date + normalized excerpt text.
 */
export function computeEvidenceFingerprint(
  date: string | null,
  excerpt: string
): string {
  const normText = excerpt.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 220);
  return `FP-${stableHash(`${date ?? "undated"}|${normText}`)}`;
}

/**
 * Deduplicate incoming evidence against an existing ledger (by ID or fingerprint).
 */
export function deduplicateEvidence(
  existing: Evidence[],
  incoming: Evidence[]
): { unique: Evidence[]; duplicateCount: number } {
  const seenIds = new Set(existing.map((e) => e.id));
  const seenFingerprints = new Set(
    existing.map((e) => e.fingerprint ?? computeEvidenceFingerprint(e.date, e.excerpt))
  );

  const unique: Evidence[] = [];
  let duplicateCount = 0;

  for (const item of incoming) {
    const fp = item.fingerprint ?? computeEvidenceFingerprint(item.date, item.excerpt);
    if (seenIds.has(item.id) || seenFingerprints.has(fp)) {
      duplicateCount += 1;
      continue;
    }
    seenIds.add(item.id);
    seenFingerprints.add(fp);
    unique.push({
      ...item,
      privacy: getPrivacyLevel(item),
      isPrivate: getPrivacyLevel(item) !== "public",
      fingerprint: fp,
    });
  }

  return { unique, duplicateCount };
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

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/.exec(trimmed);
  if (isoMatch) {
    return validateCalendarDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
  }

  const icsMatch = /^(\d{4})(\d{2})(\d{2})(?:T\d{6}Z?)?$/.exec(trimmed);
  if (icsMatch) {
    return validateCalendarDate(
      Number(icsMatch[1]),
      Number(icsMatch[2]),
      Number(icsMatch[3])
    );
  }

  const slashIsoMatch = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(trimmed);
  if (slashIsoMatch) {
    return validateCalendarDate(
      Number(slashIsoMatch[1]),
      Number(slashIsoMatch[2]),
      Number(slashIsoMatch[3])
    );
  }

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
    if (validEvidenceIds.has(id)) valid.push(id);
    else rejected.push(id);
  }

  return { valid, rejected };
}

/**
 * Strict server-side Privacy Firewall.
 * Excludes BOTH "private" AND "sensitive" records (plus any unapproved public records)
 * and blocks ANY insight or plan derived from blocked records.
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
  let sensitiveEvidenceBlocked = 0;
  let unapprovedEvidenceBlocked = 0;
  const publicEvidence: Evidence[] = [];

  for (const record of params.evidence) {
    const level = getPrivacyLevel(record);
    if (level === "sensitive") {
      sensitiveEvidenceBlocked += 1;
      continue;
    }
    if (level === "private") {
      privateEvidenceBlocked += 1;
      continue;
    }
    if (!approvedSet.has(record.id)) {
      unapprovedEvidenceBlocked += 1;
      continue;
    }
    publicEvidence.push(record);
  }

  if (sensitiveEvidenceBlocked > 0) {
    blockedReasons.push(
      `Blocked ${sensitiveEvidenceBlocked} sensitive evidence record(s).`
    );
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
        `Blocked insight "${insight.title}" (no verifiable public evidence IDs).`
      );
      continue;
    }
    if (allRefs.some((id) => !publicEvidenceIdSet.has(id))) {
      insightsBlocked += 1;
      blockedReasons.push(
        `Blocked insight "${insight.title}" (references private, sensitive, or unapproved evidence).`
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
        `Blocked plan "${plan.goal}" (depends on private, sensitive, or excluded references).`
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
      sensitiveEvidenceBlocked,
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
  let sensitiveCount = 0;
  let publicCount = 0;
  let verifiedCount = 0;
  let totalExpenses = 0;
  let expenseRecordCount = 0;
  let minDate: string | null = null;
  let maxDate: string | null = null;

  const yearCounts = new Map<number, number>();

  for (const rec of evidence) {
    const level = getPrivacyLevel(rec);
    if (level === "sensitive") sensitiveCount += 1;
    else if (level === "private") privateCount += 1;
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
        sensitiveCount: 0,
        expenseTotal: 0,
        categories: {},
      };
      existing.count += 1;
      if (level === "sensitive") existing.sensitiveCount += 1;
      else if (level === "private") existing.privateCount += 1;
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
        sensitiveCount: 0,
        expenseTotal: 0,
        categories: {},
      };
      monthly.push(bucket);
      if (bucket.count === 0) missingMonths.push(monthKey);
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
    sensitiveCount,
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

const DIMENSION_KEYWORDS: Record<LifeDimensionKey, RegExp> = {
  Productivity: /\b(work|project|projects|ship|launch|deploy|task|career|retro|sprint|calendar|office|meeting|client)\b/i,
  Learning: /\b(learn|learning|course|study|book|read|sql|ml|ai|workshop|cert|research|skill)\b/i,
  Relationships: /\b(relationship|relationships|friend|friends|family|team|community|partner|dinner|trip|social|mentor)\b/i,
  Finances: /\b(finance|finances|expense|expenses|budget|spend|spending|salary|invest|save|saving|receipt|purchase|laptop)\b/i,
  "Personal Growth": /\b(goal|goals|reflection|journal|growth|habit|habits|mindset|review|plan|clarity|scope|decision)\b/i,
  "Well-being": /\b(health|well-being|wellbeing|sleep|run|gym|walk|workout|doctor|therapy|therapist|rest|burnout|stress|fitness)\b/i,
};

/**
 * Derive Life Fingerprint evidence density across 6 dimensions strictly from actual records.
 * Returns relative record density (0-100 scaled to max dimension) — NEVER subjective scores.
 */
export function computeLifeFingerprint(evidence: Evidence[]): LifeDimensionStat[] {
  const keys = Object.keys(DIMENSION_KEYWORDS) as LifeDimensionKey[];
  const buckets = keys.map((dimension) => ({
    dimension,
    evidenceIds: [] as string[],
    categoriesSet: new Set<string>(),
  }));

  for (const rec of evidence) {
    const hay = `${rec.category} ${rec.source} ${rec.excerpt} ${rec.observation}`;
    let matchedAny = false;
    for (const bucket of buckets) {
      if (DIMENSION_KEYWORDS[bucket.dimension].test(hay)) {
        bucket.evidenceIds.push(rec.id);
        bucket.categoriesSet.add(rec.category);
        matchedAny = true;
      }
    }
    if (!matchedAny) {
      const growthBucket = buckets.find((b) => b.dimension === "Personal Growth");
      if (growthBucket) {
        growthBucket.evidenceIds.push(rec.id);
        growthBucket.categoriesSet.add(rec.category);
      }
    }
  }

  const maxCount = Math.max(1, ...buckets.map((b) => b.evidenceIds.length));
  const totalCount = Math.max(1, evidence.length);

  return buckets.map((b) => ({
    dimension: b.dimension,
    count: b.evidenceIds.length,
    densityPercent:
      b.evidenceIds.length === 0
        ? 0
        : Math.round((b.evidenceIds.length / maxCount) * 100),
    sharePercent:
      evidence.length === 0
        ? 0
        : Math.round((b.evidenceIds.length / totalCount) * 100),
    sufficient: b.evidenceIds.length >= 3,
    categoriesMatched: Array.from(b.categoriesSet).sort(),
    evidenceIds: b.evidenceIds,
  }));
}

/**
 * Deterministic lookup helpers used in UI and as Gemini function-calling tools in Ask ANVAY.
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
        sensitiveCount: stats.sensitiveCount,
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
 * Generate RFC 5545 .ics calendar events for Future Architect plans.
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

export function formatStoryAsMarkdown(story: PublicStory): string {
  const includedSections = story.sections.filter((s) => !s.excluded);
  const lines: string[] = [
    `# ${story.title}`,
    `*${story.subtitle}*`,
    "",
    `Year: ${story.yearLabel} | Generated: ${new Date(story.generatedAt).toISOString().slice(0, 10)}`,
    "",
  ];
  if (story.yearInOneSentence) {
    lines.push(`> ${story.yearInOneSentence}`, "");
  }
  lines.push(story.openingNote, "");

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
  if (story.letterToFutureSelf) {
    lines.push("", "## A Letter to My Future Self", story.letterToFutureSelf);
  }
  lines.push("");
  lines.push("---");
  lines.push(
    `Privacy Firewall Report: ${story.firewallReport.publicEvidenceSubmitted} public approved, ${story.firewallReport.privateEvidenceBlocked} private blocked, ${story.firewallReport.sensitiveEvidenceBlocked} sensitive blocked, ${story.firewallReport.insightsBlocked} insight(s) blocked.`
  );
  return lines.join("\n");
}

export function formatStoryAsPlainText(story: PublicStory): string {
  const includedSections = story.sections.filter((s) => !s.excluded);
  const lines: string[] = [
    story.title.toUpperCase(),
    story.subtitle,
    `Year: ${story.yearLabel} | Generated: ${new Date(story.generatedAt).toISOString().slice(0, 10)}`,
    "",
  ];
  if (story.yearInOneSentence) {
    lines.push(`"${story.yearInOneSentence}"`, "");
  }
  lines.push(story.openingNote, "");

  for (const section of includedSections) {
    lines.push(section.heading.toUpperCase());
    lines.push("-".repeat(Math.min(60, section.heading.length)));
    lines.push(section.body);
    if (section.evidenceIds.length > 0) {
      lines.push(`References: ${section.evidenceIds.join(", ")}`);
    }
    lines.push("");
  }

  lines.push("LOOKING AHEAD");
  lines.push("-------------");
  lines.push(story.closingCommitment);
  if (story.letterToFutureSelf) {
    lines.push("", "LETTER TO FUTURE SELF", "---------------------", story.letterToFutureSelf);
  }
  lines.push("");
  lines.push(
    `Privacy Firewall Audit: ${story.firewallReport.publicEvidenceSubmitted} public approved, ${story.firewallReport.privateEvidenceBlocked} private blocked, ${story.firewallReport.sensitiveEvidenceBlocked} sensitive blocked, ${story.firewallReport.insightsBlocked} insight(s) blocked.`
  );
  return lines.join("\n");
}
