import { expect, test } from "@playwright/test";

/**
 * End-to-end tests mocking Gemini API endpoints ONLY inside Playwright network interception.
 * Production code never silently substitutes mock output.
 */
test("full workflow: load demo, ingest CSV, analyze, challenge in courtroom, plan, and export privacy-safe story", async ({
  page,
}) => {
  await page.route("**/api/status**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        configured: true,
        model: "gemini-3.8-flash",
        modelAvailable: true,
        message: "Mocked for E2E test only.",
      }),
    });
  });

  await page.route("**/api/analyze", async (route) => {
    const body = route.request().postDataJSON() as {
      evidence: Array<{ id: string; isPrivate: boolean }>;
    };
    const pubId = body.evidence.find((e) => !e.isPrivate)?.id ?? body.evidence[0].id;
    const privId = body.evidence.find((e) => e.isPrivate)?.id ?? pubId;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        insights: [
          {
            id: "INS-E2E-1",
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
            title: "Private health insight",
            kind: "pattern",
            conclusion: "Must be blocked by Privacy Firewall.",
            explanation: "References private record.",
            supportingEvidenceIds: [privId],
            contradictoryEvidenceIds: [],
            confidence: "weak",
            alternativeExplanations: ["Seasonal sleep variance."],
            limitations: ["Single private note."],
            epistemicNote: "Private record only.",
            status: "accepted",
            rejectedCitationIds: [],
            revisionHistory: [],
          },
        ],
        intentions: [],
        missingQuestions: [
          {
            id: "GAP-E2E-1",
            focusArea: "Coverage",
            monthOrCategory: "2026-03",
            question: "What happened in March 2026?",
            rationale: "No evidence recorded for March.",
          },
        ],
        analysisSummary: {
          analyzedAt: "2026-12-19T05:30:00.000Z",
          model: "gemini-3.8-flash",
          evidenceCount: body.evidence.length,
          rejectedCitationsCount: 0,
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
          challengeReason: "Scope cut also coincided with ending client migration.",
          verdict: "revised",
          rationale: "Nuanced the claim to reflect both scope cut and reduced client load.",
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
      evidence: Array<{ id: string; isPrivate: boolean }>;
      insights: Array<{ id: string }>;
    };
    // Assert private evidence is NOT transmitted in Story Studio payload
    expect(body.evidence.every((e) => !e.isPrivate)).toBe(true);
    expect(body.insights.some((i) => i.id === "INS-E2E-PRIV")).toBe(false);

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        story: {
          title: "A Year of Deliberate Scope",
          subtitle: "Public edition grounded in verified evidence",
          yearLabel: "2026",
          openingNote: "Shared exclusively from approved public records.",
          sections: [
            {
              id: "STR-1",
              heading: "Shipping Project Atlas v1",
              body: "After narrowing scope in September, v1 shipped publicly in November.",
              kind: "achievement",
              evidenceIds: body.evidence[0] ? [body.evidence[0].id] : [],
              excluded: false,
            },
          ],
          closingCommitment: "Protect focus and review quarterly.",
          generatedAt: "2026-12-19T05:32:00.000Z",
          firewallReport: {
            publicEvidenceSubmitted: body.evidence.length,
            privateEvidenceBlocked: 0,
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

  // 1. Load app and synthetic demo dataset
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /ANVAY — Your Year, Reconsidered/i })).toBeVisible();
  await page.getByRole("button", { name: "Load Demo Dataset" }).click();
  await expect(page.getByText(/Synthetic Demo Input Dataset Loaded/i)).toBeVisible();

  // 2. Run Gemini Analysis (accept consent dialog first)
  await page.getByRole("button", { name: "Run Gemini Analysis" }).click();
  await page.getByRole("button", { name: "I Understand, Continue" }).click();
  await expect(page.getByText("Scope reset restored shipping momentum")).toBeVisible();

  // 3. Challenge insight in AI Courtroom
  await page.getByRole("button", { name: "Challenge in Courtroom" }).first().click();
  await page.getByLabel(/Why should this claim be re-examined/i).fill(
    "Scope cut coincided with ending the extra client migration."
  );
  await page.getByRole("button", { name: "Run Verification Pass" }).click();
  await expect(
    page.getByText("Scope reset and lighter client load preceded shipping")
  ).toBeVisible();

  // 4. Generate Future Architect plan and toggle action completion
  await page.getByRole("button", { name: "Future Architect" }).click();
  await page.getByRole("button", { name: /Generate 30 \/ 90 \/ Annual Plan/i }).click();
  await expect(page.getByText("Prune backlog to top 5 items")).toBeVisible();
  await page.getByRole("button", { name: /Prune backlog to top 5 items/i }).click();
  await expect(page.getByText("1/1")).toBeVisible();

  // 5. Generate privacy-safe story in Story Studio
  await page.getByRole("button", { name: "Story Studio" }).click();
  await page.getByRole("button", { name: "Generate Privacy-Safe Story" }).click();
  await expect(page.getByText("A Year of Deliberate Scope")).toBeVisible();
  await expect(page.getByText(/Server Privacy Firewall Audit/i)).toBeVisible();

  // 6. Verify Evidence Vault search & CSV upload
  await page.getByRole("button", { name: "Evidence Vault" }).click();
  await page.setInputFiles("#evidence-file-input", {
    name: "extra-note.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("date,category,description\n2026-03-10,Learning,Read systems design book\n"),
  });
  await page.getByRole("button", { name: "Ingest Evidence" }).click();
  await expect(page.getByText("extra-note.csv").first()).toBeVisible();
});
