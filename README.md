# ANVAY — Your Year, Reconsidered

**ANVAY** is a competition-grade, evidence-grounded, privacy-first GenAI year-in-review intelligence application built with **Next.js App Router**, **TypeScript strict mode**, **Tailwind CSS**, **Recharts**, **Zod**, **Papa Parse**, **IndexedDB**, and the official **`@google/genai`** SDK.

Unlike generic AI recaps that invent stories or fabricate mood/productivity scores, ANVAY anchors every insight, contradiction, courtroom revision, chat response, future plan, and public narrative to **application-generated stable evidence IDs** and **deterministic TypeScript calculations**.

---

## Key Modules

1. **Universal Evidence Ingestion (`Evidence Vault`)** — Multi-file upload for CSV, JSON, TXT, MD, ICS calendars, PDFs, images, audio, and pasted journal text. Validates extensions, sizes, and content. Structured files parse locally via Papa Parse / RFC 5545 ICS / JSON / text splitting; PDFs, images, audio, and optional text normalization use Gemini multimodal structured outputs. New records default to **`isPrivate: true`**.
2. **Evidence Vault** — Searchable, filterable, inline-editable evidence ledger with ID, source, date (`null` if missing — never invented), category, verbatim excerpt, factual observation, context notes, verification toggle, privacy toggle, and deletion.
3. **Annual Intelligence Engine (`Overview`)** — Real Gemini structured outputs identifying patterns, achievements, obstacles, turning points, contradictions, and blind spots. Validates every citation against the real ledger and rejects fabricated IDs. Distinguishes observation vs. interpretation and correlation vs. causation.
4. **Interactive Year Timeline (`Timeline`)** — Recharts monthly activity and category distribution charts, documented spend sums (only when numeric amounts exist), evidence coverage percentage, missing months highlight, milestone cards, and chronological timeline. Zero fabricated mood/productivity/energy scores.
5. **Intention vs Reality** — Compares explicitly stated goals against documented outcomes and conflicting records (`aligned`, `partial`, `conflicting`, `unknown`).
6. **AI Courtroom** — Independent skeptical Gemini verification pass examining original claim, supporting evidence, contradictory evidence, and user challenge/additional evidence. Returns `supported`, `revised`, `rejected`, or `insufficient_evidence` with revision history and diff.
7. **Ask ANVAY** — Evidence-grounded conversational Q&A using **Gemini function calling** over deterministic TypeScript ledger tools (`get_monthly_totals`, `get_category_counts`, `get_date_range_summary`, `lookup_evidence`). Includes clickable citation chips, uncertainty disclosures, and targeted follow-up questions when evidence is insufficient.
8. **Missing Chapters** — Highlights missing months and low-evidence categories, generates personalized reflection prompts, and lets answers become new private evidence records.
9. **Future Architect** — Generates 30-day, 90-day, and annual action plans exclusively from **accepted or revised** insights, with inline editing, completion tracking, and downloadable `.ics` calendar events.
10. **Alternate Futures** — Hypothetical scenario explorer based on user-selected habits/commitments with explicit assumptions, tradeoffs, limitations, and non-prediction disclaimers (`isPrediction: false`).
11. **Privacy Firewall** — Enforced server-side before calling Gemini for public stories (and defense-in-depth filtered on the client). Blocks private records, unapproved records, and any insights or plans referencing private/unapproved IDs. Never forwards private chat history or summaries.
12. **Story Studio** — Approval preview, section removal/restore before export, responsive editorial layout, Print-to-PDF (`@media print`), and downloadable Markdown/text export.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```
*(On Windows PowerShell where `npm.ps1` may be blocked by execution policy, use `npm.cmd`.)*

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and set your real [Google AI Studio](https://aistudio.google.com/apikey) key:

```bash
GEMINI_API_KEY=your_real_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

All API credentials remain **strictly server-side**. ANVAY never silently substitutes mocked AI responses in production — when `GEMINI_API_KEY` is missing, AI routes explicitly return `503 GEMINI_NOT_CONFIGURED`.

### 3. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). Use the **Verify Model** button in Overview to check live model availability against your API key via `/api/status?verify=true`.

---

## Demo Experience

Click **Load Demo Dataset** on Overview to load a clearly labelled synthetic 2026 **input dataset** (raw journal entries, expense CSV rows, ICS calendar events, and JSON project logs — **no pre-generated AI answers**). It intentionally includes:
- Missing months (`2026-03` and `2026-08`)
- Contradictory evidence (dining spend goal vs. actual receipts; claimed April balance vs. late-night calendar/commit logs)
- A private health/therapy reflection (`isPrivate: true`)
- A realistic September turning point (scope reduction + 6:30pm boundary)

---

## Testing & Verification Commands

```bash
# ESLint
npm run lint

# TypeScript strict typecheck
npm run typecheck

# Vitest unit tests (CSV/ICS/JSON/TXT parsing, date handling, citation validation,
# Privacy Firewall, numerical aggregation, Zod error rejection, prompt-injection escaping)
npm test

# Playwright end-to-end tests (install Chromium once with: npx playwright install chromium)
npm run test:e2e

# Production build
npm run build
```

---

## Security & Privacy Summary

- Uploaded files and user text are wrapped in `<untrusted_data>` fences with closing-tag defanging so content cannot override system instructions.
- Every API request and Gemini JSON response is strictly validated with **Zod v4**.
- Rate limiting (sliding window per IP), request timeouts, bounded retries on transient errors, and safe error serialization prevent secret/evidence leakage.
- Explicit user consent modal is required before sending personal evidence to Gemini.
- Workspace data is stored locally in IndexedDB with a one-click **Clear All Data** option.
- No unsafe HTML rendering (`dangerouslySetInnerHTML` is never used).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system design and API details.

---

## Deployment

Deploy seamlessly to Vercel, Cloud Run, or any Node.js `>= 22` host:
1. Configure `GEMINI_API_KEY` and `GEMINI_MODEL` (plus optional `ANVAY_RATE_LIMIT_PER_MINUTE` and `ANVAY_GEMINI_TIMEOUT_MS`) as server-side environment variables.
2. Run `npm run build` followed by `npm start`.
3. Note: the built-in in-memory rate limiter is ideal for single-node/demo deployments; swap to Redis/Upstash for multi-instance production scaling.
