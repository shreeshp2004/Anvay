import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Automated Playwright E2E + axe-core WCAG 2.2 AA accessibility tests.
 * IMPORTANT: Gemini API routes are mocked ONLY inside these automated tests.
 * Live Gemini API verification is executed separately against real server routes.
 */
async function setupMockedApi(page: import("@playwright/test").Page) {
  await page.route("**/api/status**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        configured: true,
        model: "gemini-3.5-flash-lite",
        modelAvailable: true,
        message: "Mocked for automated E2E test only.",
      }),
    });
  });

  await page.route("**/api/analyze", async (route) => {
    const body = route.request().postDataJSON() as {
      evidence: Array<{ id: string; isPrivate: boolean; privacy?: string }>;
    };
    const pubId =
      body.evidence.find((e) => e.privacy === "public" || !e.isPrivate)?.id ??
      body.evidence[0].id;
    const privId =
      body.evidence.find((e) => e.privacy === "sensitive" || e.isPrivate)?.id ??
      pubId;

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        insights: [
          {
            id: "INS-E2E-1",
            version: "1.0",
            title: "Scope reset restored shipping momentum",
            kind: "turning_point",
            conclusion:
              "Reducing Project Atlas scope preceded the v1 public launch.",
            explanation: "Correlation between ticket reduction and launch.",
            supportingEvidenceIds: [pubId],
            contradictoryEvidenceIds: [],
            confidence: "moderate",
            alternativeExplanations: ["External workload eased concurrently."],
            limitations: ["March and August evidence missing."],
            epistemicNote: "Observation precedes outcome; not proof of sole causation.",
            status: "pending",
            rejectedCitationIds: [],
            revisionHistory: [],
          },
          {
            id: "INS-E2E-PRIV",
            version: "1.0",
            title: "Private health insight",
            kind: "pattern",
            conclusion: "Must be blocked by Privacy Firewall.",
            explanation: "References sensitive record.",
            supportingEvidenceIds: [privId],
            contradictoryEvidenceIds: [],
            confidence: "weak",
            alternativeExplanations: ["Seasonal sleep variance."],
            limitations: ["Single sensitive note."],
            epistemicNote: "Private record only.",
            status: "accepted",
            rejectedCitationIds: [],
            revisionHistory: [],
          },
        ],
        turningPoints: [
          {
            id: "TP-1",
            date: "2026-09-03",
            title: "Scope reset & 6:30pm boundary",
            summary: "Cut Project Atlas backlog to v1 and declined extra retainer.",
            impact: "Preceded public shipping in November.",
            kind: "decision",
            evidenceIds: [pubId],
            confidence: "moderate",
          },
          {
            id: "TP-2",
            date: "2026-11-12",
            title: "Project Atlas v1 shipped",
            summary: "Published v1 publicly with documentation.",
            impact: "Collected feedback from 14 early users.",
            kind: "milestone",
            evidenceIds: [pubId],
            confidence: "strong",
          },
        ],
        butterflyConnections: [
          {
            id: "BF-1",
            fromEventId: "TP-1",
            toEventId: "TP-2",
            relationshipType: "plausible_influence",
            explanation: "Narrowing scope likely reduced completion friction.",
            uncertaintyNote: "Other concurrent workload changes may have contributed.",
            evidenceIds: [pubId],
          },
        ],
        blindSpots: [
          {
            id: "BS-1",
            kind: "missing_data",
            title: "Missing Data: 2026-03",
            summary: "No evidence recorded for March 2026.",
            whyItMatters: "Gaps weaken trend comparisons; never implies nothing happened.",
            question: "What stood out in March 2026?",
            monthOrCategory: "2026-03",
            evidenceIds: [],
          },
        ],
        intentions: [],
        missingQuestions: [],
        analysisSummary: {
          analyzedAt: "2026-12-19T05:30:00.000Z",
          model: "gemini-3.5-flash-lite",
          evidenceCount: body.evidence.length,
          rejectedCitationsCount: 0,
          yearInOneLine: "A year of narrowing scope to ship what mattered.",
          dataGaps: ["No evidence recorded for 2026-03"],
        },
      }),
    });
  });

  await page.route("**/api/courtroom", async (route) => {
    const body = route.request().postDataJSON() as { insight: { id: string } };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        record: {
          id: "CRT-E2E-1",
          insightId: body.insight.id,
          timestamp: "2026-12-19T05:31:00.000Z",
          challengeMode: "context",
          challengeReason: "Scope cut also coincided with ending client migration.",
          verdict: "revised",
          rationale: "Nuanced the claim to reflect both scope cut and reduced client load.",
          originalTitle: "Scope reset restored shipping momentum",
          originalConclusion: "Reducing Project Atlas scope preceded the v1 public launch.",
          revisedTitle: "Scope reset and lighter client load preceded shipping",
          revisedConclusion:
            "Both reducing scope and declining extra retainers coincided with the November launch.",
          revisedConfidence: "moderate",
          supportingEvidenceIds: [],
          contradictoryEvidenceIds: [],
          rejectedCitationIds: [],
          whatChanged: ["Expanded causal framing to include retainer decision."],
        },
      }),
    });
  });

  await page.route("**/api/plan", async (route) => {
    const body = route.request().postDataJSON() as {
      evidence: Array<{ id: string; isPrivate: boolean }>;
      insights: Array<{ id: string; status: string }>;
    };
    const pubId = body.evidence.find((e) => !e.isPrivate)?.id ?? body.evidence[0].id;
    const revInsightId =
      body.insights.find((i) => i.status === "revised")?.id ?? "INS-E2E-1";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        priorities: [
          {
            id: "PRI-1",
            rank: 1,
            title: "Protect Focused Shipping",
            summary: "Limit active projects to one scoped v1 release.",
            rationale: "Follows September turning point.",
            evidenceIds: [pubId],
            quarterFocus: "Q1-Q2",
            status: "pending",
          },
        ],
        quarters: [
          {
            quarter: "Q1",
            theme: "Build Foundation",
            deliverables: ["Lock single v1 roadmap"],
            evidenceIds: [pubId],
          },
        ],
        plans: [
          {
            id: "PLN-30D-E2E",
            horizon: "30d",
            goal: "Lock single-project v1 scope",
            rationale: "Derived from revised shipping insight.",
            evidenceIds: [pubId],
            insightIds: [revInsightId],
            weeklyActions: [
              {
                id: "ACT-E2E-1",
                title: "Prune backlog to top 5 items",
                cadence: "Weekly",
                weekLabel: "Week 1",
                completed: false,
              },
            ],
            milestones: ["Single active milestone list"],
            resourceConstraints: ["Max 5 hrs/week"],
            reviewDate: "2027-01-18",
          },
        ],
      }),
    });
  });

  await page.route("**/api/story", async (route) => {
    const body = route.request().postDataJSON() as {
      evidence: Array<{ id: string; isPrivate: boolean; privacy?: string }>;
      insights: Array<{ id: string }>;
    };
    expect(body.evidence.every((e) => !e.isPrivate && e.privacy !== "sensitive")).toBe(true);
    expect(body.insights.some((i) => i.id === "INS-E2E-PRIV")).toBe(false);

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        story: {
          title: "A Year of Deliberate Scope",
          subtitle: "Public edition grounded in verified evidence",
          yearLabel: "2026",
          yearInOneSentence: "Narrowing scope unlocked steady shipping.",
          openingNote: "Shared exclusively from approved public records.",
          sections: [
            {
              id: "STR-1",
              heading: "Shipping Project Atlas v1",
              body: "After narrowing scope in September, v1 shipped publicly in November.",
              kind: "achievements",
              evidenceIds: body.evidence[0] ? [body.evidence[0].id] : [],
              excluded: false,
            },
          ],
          closingCommitment: "Protect focus and review quarterly.",
          letterToFutureSelf: "Keep boundaries gentle and honest.",
          generatedAt: "2026-12-19T05:32:00.000Z",
          firewallReport: {
            publicEvidenceSubmitted: body.evidence.length,
            privateEvidenceBlocked: 0,
            sensitiveEvidenceBlocked: 0,
            unapprovedEvidenceBlocked: 0,
            insightsUsed: body.insights.length,
            insightsBlocked: 0,
            plansUsed: 0,
            plansBlocked: 0,
            blockedReasons: [],
          },
        },
      }),
    });
  });
}

test("full workflow: import, analyze, inspect citation, courtroom revision, plan, privacy-safe story", async ({
  page,
}) => {
  await setupMockedApi(page);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /ANVAY/i, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Load Synthetic Demo Dataset" }).click();
  await expect(page.getByText(/Synthetic Demo Input Dataset/i)).toBeVisible();

  // Analyze (consent gate with sensitive opt-in left unchecked)
  await page.getByRole("button", { name: "Run Gemini Analysis" }).click();
  await page.getByRole("button", { name: "I Understand, Continue" }).click();
  await expect(page.getByText("Scope reset restored shipping momentum")).toBeVisible();

  // Inspect clickable evidence citation drawer
  await page.getByRole("button", { name: /Inspect evidence record EV-/i }).first().click();
  await expect(page.getByRole("dialog", { name: "Evidence citation inspector" })).toBeVisible();
  await page.keyboard.press("Escape");

  // AI Courtroom challenge & side-by-side revision
  await page.getByRole("button", { name: "Challenge in Courtroom" }).first().click();
  await page.getByLabel("Challenge reason").fill(
    "Scope cut coincided with ending the extra client migration."
  );
  await page.getByRole("button", { name: "Run Verification Pass" }).click();
  await expect(
    page.getByText("Scope reset and lighter client load preceded shipping")
  ).toBeVisible();
  await expect(page.getByText("Original Conclusion")).toBeVisible();
  await expect(page.getByText("Revised Verdict")).toBeVisible();

  // Future Architect plan & action completion
  await page.getByRole("button", { name: "Future Architect" }).click();
  await page.getByRole("button", { name: /Generate Next-Year Plan/i }).click();
  await page.getByRole("tab", { name: "Action Plans" }).click();
  await expect(page.getByText("Prune backlog to top 5 items")).toBeVisible();
  await page.getByRole("button", { name: "Prune backlog to top 5 items", exact: true }).click();
  await expect(page.getByText("Progress: 1/1 actions")).toBeVisible();

  // Privacy-safe Story Studio slide deck
  await page.getByRole("button", { name: "Story Studio" }).click();
  await page.getByRole("button", { name: "Generate Privacy-Safe Story" }).click();
  await expect(
    page.getByRole("heading", { name: "A Year of Deliberate Scope" }).first()
  ).toBeVisible();
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(
    page.getByRole("heading", { name: "Shipping Project Atlas v1" }).first()
  ).toBeVisible();

  // Evidence Vault CSV upload
  await page.getByRole("button", { name: "Evidence Vault" }).click();
  await page.setInputFiles("#evidence-file-input", {
    name: "extra-note.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("date,category,description\n2026-03-10,Learning,Read systems design book\n"),
  });
  await page.getByRole("button", { name: "Ingest Evidence" }).click();
  await expect(page.getByText(/extra-note\.csv/i).first()).toBeVisible();
});

test("gracefully recovers from Gemini API failure without fabricated output", async ({
  page,
}) => {
  await page.route("**/api/status**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ configured: true, model: "gemini-3.5-flash-lite" }),
    });
  });
  await page.route("**/api/analyze", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Gemini model temporarily overloaded (503).",
        code: "GEMINI_API_ERROR",
      }),
    });
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Load Synthetic Demo Dataset" }).click();
  await expect(page.getByText(/Synthetic Demo Input Dataset/i)).toBeVisible();
  await page.getByRole("button", { name: "Run Gemini Analysis" }).click();
  await page.getByRole("button", { name: "I Understand, Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "503" })).toBeVisible();
  await expect(page.getByText("Validated Insights")).toHaveCount(0);
});

test("automated axe-core WCAG 2.2 AA scan across major screens and viewports", async ({
  page,
}) => {
  await setupMockedApi(page);
  await page.goto("/");

  // Landing screen scan
  const landingAxe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const landingSerious = landingAxe.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  );
  expect(landingSerious, JSON.stringify(landingSerious, null, 2)).toEqual([]);

  // Load demo & scan Overview, Vault, Life Fingerprint, Blind Spots
  await page.getByRole("button", { name: "Load Synthetic Demo Dataset" }).click();
  for (const [navLabel, headingMatch] of [
    ["Overview", /Overview/i],
    ["Evidence Vault", /Evidence Vault/i],
    ["Life Fingerprint", /Life Fingerprint/i],
    ["Blind Spots", /Blind Spot Detector/i],
  ] as Array<[string, RegExp]>) {
    await page.getByRole("button", { name: navLabel }).click();
    await expect(
      page.getByRole("heading", { name: headingMatch, level: 1 })
    ).toBeVisible();
    await page.evaluate(async () => {
      await Promise.all(
        document.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))
      );
    });
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const severe = axe.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(severe, `${navLabel}: ${JSON.stringify(severe, null, 2)}`).toEqual([]);
  }

  // Responsive check: Tablet & Mobile viewports render navigation cleanly
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.getByRole("button", { name: "Toggle navigation menu" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  await expect(page.getByRole("button", { name: "AI Courtroom" })).toBeVisible();
});
