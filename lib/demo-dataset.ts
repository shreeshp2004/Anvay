import type { Evidence } from "./types";
import { parseCsvToEvidence, parseIcsToEvidence, parseJsonToEvidence, parseTextToEvidence } from "./parsers";

/**
 * Clearly labelled synthetic 2026 INPUT dataset (raw journal entries, calendar events,
 * expense CSV rows, and project logs). Contains NO pre-generated AI answers.
 *
 * Deliberately designed features:
 * - Covers 2026 with deliberate MISSING MONTHS (March & August have 0 records)
 * - Contradictory evidence: goal to cut discretionary dining/delivery vs rising spend,
 *   and claiming "work-life balance improved" while late-night deploys/meetings cluster
 * - Private record: therapy/health reflection marked isPrivate: true
 * - Turning point: September 2026 schedule reset and project scope reduction
 */
export const DEMO_JOURNAL_TXT = `2026-01-06: Goal for 2026: I want to cut dining-out and delivery spending below $250/month, protect evenings after 7pm, and finish one meaningful portfolio project.

2026-01-19: Strong start to the year. Completed morning runs three times this week and drafted the initial architecture outline for Project Atlas.

2026-02-11: Energy felt stretched after taking on the extra client migration. Missed two planned evening workouts because meetings ran past 7:30pm.

2026-04-08: Felt like my work-life balance finally improved compared with February — I started blocking Friday mornings for deep focus.

2026-05-14: Private health reflection: Spoke with my doctor and therapist about recurring insomnia and afternoon headaches after late-night screen time. Asked to keep this strictly personal and off any shared review.

2026-06-22: Half-year check-in: Project Atlas hit a plateau because I kept saying yes to small ad-hoc requests. Not sure if my spending goal is actually holding up.

2026-07-09: Completed the SQL & data modeling course module. Enjoyed structured learning blocks much more than open-ended side tinkering.

2026-09-03: Turning point: Declined the extra advisory retainer and moved to a strict 6:30pm laptop shutdown rule after reading my August burnout note (not saved here). Cut Project Atlas scope to a single v1 release.

2026-10-18: Shipping momentum returned right after cutting scope. First two weeks of October had fewer late commits and steadier mornings.

2026-11-12: Shipped Project Atlas v1 publicly with clear documentation and collected feedback from 14 early users.

2026-12-07: Year-end reflection: Overall I feel more deliberate about scope and calendar boundaries than in January, though I still need honest numbers on spending and lost evenings.`;

export const DEMO_EXPENSES_CSV = `date,category,description,amount,currency,isPrivate
2026-01-24,Finance,Restaurant dinners and delivery orders (Jan summary),215,USD,false
2026-02-21,Finance,Takeout and coffee runs during migration sprint,340,USD,false
2026-04-27,Finance,Food delivery and late-night snacks,390,USD,false
2026-05-25,Finance,Dining out with friends and takeout,410,USD,false
2026-06-28,Finance,Food delivery apps monthly total,365,USD,false
2026-07-19,Finance,Data modeling course tuition,120,USD,false
2026-09-26,Finance,Dining and delivery orders (post-reset),235,USD,false
2026-10-29,Finance,Dining and delivery orders,210,USD,false
2026-11-28,Finance,Dining out and celebration dinner,275,USD,false
2026-12-10,Finance,Books and annual learning tools,95,USD,false`;

export const DEMO_CALENDAR_ICS = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ANVAY DEMO//Synthetic Calendar 2026//EN
BEGIN:VEVENT
DTSTART:20260112T080000Z
SUMMARY:Weekly Morning Run
CATEGORIES:Health
DESCRIPTION:Planned 5k run before work.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260218T203000Z
SUMMARY:Client Migration War Room (Late Evening)
CATEGORIES:Work
DESCRIPTION:Emergency cutover call running until 10pm.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260417T200000Z
SUMMARY:Late-Night Sprint Sync
CATEGORIES:Work
DESCRIPTION:Team sync scheduled at 8pm despite boundary goal.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260424T210000Z
SUMMARY:Weekend Release Prep Call
CATEGORIES:Work
DESCRIPTION:Late Friday release prep overlapping evening hours.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260519T180000Z
SUMMARY:Product Scoping Workshop
CATEGORIES:Work
DESCRIPTION:Two-hour workshop adding three extra integrations.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260715T190000Z
SUMMARY:Study Group: Data Modeling
CATEGORIES:Learning
DESCRIPTION:Completed schema normalization lab.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260908T183000Z
SUMMARY:Hard Stop Calendar Block (Recurring)
CATEGORIES:Health
DESCRIPTION:New recurring 6:30pm shutdown boundary.
END:VEVENT
BEGIN:VEVENT
DTSTART:20261014T073000Z
SUMMARY:Morning Walk & Planning
CATEGORIES:Health
DESCRIPTION:No-phone walk before opening laptop.
END:VEVENT
BEGIN:VEVENT
DTSTART:20261115T160000Z
SUMMARY:Project Atlas Demo Day
CATEGORIES:Projects
DESCRIPTION:Public demo walkthrough with 14 early users.
END:VEVENT
BEGIN:VEVENT
DTSTART:20261205T100000Z
SUMMARY:Annual Review Preparation
CATEGORIES:Reflection
DESCRIPTION:Collected notes and logs across the year.
END:VEVENT
END:VCALENDAR`;

export const DEMO_PROJECT_LOGS_JSON = JSON.stringify(
  {
    records: [
      {
        date: "2026-01-28",
        category: "Projects",
        summary: "Project Atlas: initialized repository and wrote core spec.",
        observation: "Initial spec and repo setup completed in January.",
        isPrivate: false,
      },
      {
        date: "2026-02-26",
        category: "Projects",
        summary: "Late-night deployment log: 3 commits pushed after 10:30pm.",
        observation: "Three late-night commits logged during migration crunch.",
        isPrivate: false,
      },
      {
        date: "2026-04-29",
        category: "Projects",
        summary: "Late-night patch session: 4 commits pushed between 9pm and midnight.",
        observation: "Four evening/midnight commits contradict claimed April balance.",
        isPrivate: false,
      },
      {
        date: "2026-06-18",
        category: "Projects",
        summary: "Scope check: backlog grew from 12 to 29 open tickets after ad-hoc requests.",
        observation: "Open backlog expanded by 17 tickets during Q2.",
        isPrivate: false,
      },
      {
        date: "2026-09-10",
        category: "Projects",
        summary: "Closed 14 nice-to-have tickets; locked Project Atlas v1 scope.",
        observation: "Major scope reduction executed one week after September reset.",
        isPrivate: false,
      },
      {
        date: "2026-10-21",
        category: "Projects",
        summary: "All commits completed between 9am and 6:15pm for two consecutive weeks.",
        observation: "Two-week window recorded zero late-night commits.",
        isPrivate: false,
      },
      {
        date: "2026-11-12",
        category: "Projects",
        summary: "Tagged Project Atlas v1.0.0 release and published documentation.",
        observation: "Public v1.0.0 release shipped in November.",
        isPrivate: false,
      },
      {
        date: "2026-12-09",
        category: "Projects",
        summary: "Received feedback threads from 14 early users; 3 requested CSV import.",
        observation: "14 early users responded with concrete feature feedback.",
        isPrivate: false,
      },
    ],
  },
  null,
  2
);

/**
 * Parse the raw synthetic input files into Evidence records.
 * Notice: March and August have 0 records (Missing Chapters), the May health reflection
 * is strictly marked isPrivate: true, and NO AI insights are pre-generated.
 */
export function buildSyntheticDemoEvidence(): Evidence[] {
  const journal = parseTextToEvidence(
    DEMO_JOURNAL_TXT,
    "demo-synthetic-journal-2026.txt",
    "journal",
    { isSynthetic: true }
  ).records.map((rec) => {
    const isSensitiveHealthNote = /private health reflection|therapist|insomnia/i.test(
      rec.excerpt
    );
    return {
      ...rec,
      category: isSensitiveHealthNote ? "Health" : rec.category,
      isPrivate: isSensitiveHealthNote,
      privacy: isSensitiveHealthNote ? ("sensitive" as const) : ("public" as const),
      verified: true,
    };
  });

  const expenses = parseCsvToEvidence(
    DEMO_EXPENSES_CSV,
    "demo-synthetic-expenses-2026.csv",
    { isSynthetic: true }
  ).records.map((r) => ({
    ...r,
    privacy: "private" as const,
    isPrivate: true,
    verified: true,
  }));

  const calendar = parseIcsToEvidence(
    DEMO_CALENDAR_ICS,
    "demo-synthetic-calendar-2026.ics",
    { isSynthetic: true }
  ).records.map((r) => ({
    ...r,
    privacy: "public" as const,
    isPrivate: false,
    verified: true,
  }));

  const projects = parseJsonToEvidence(
    DEMO_PROJECT_LOGS_JSON,
    "demo-synthetic-project-logs-2026.json",
    { isSynthetic: true }
  ).records.map((r) => ({
    ...r,
    privacy: "public" as const,
    isPrivate: false,
    verified: true,
  }));

  return [...journal, ...expenses, ...calendar, ...projects].sort((a, b) =>
    (a.date ?? "9999-99-99").localeCompare(b.date ?? "9999-99-99")
  );
}
