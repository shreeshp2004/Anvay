# ANVAY — Your Year, Reconsidered

**ANVAY** is an evidence-grounded, privacy-first GenAI annual reflection platform built with **Next.js 16 App Router**, **TypeScript strict mode**, **Tailwind CSS v4**, **Recharts**, **Zod v4**, **Papa Parse**, **IndexedDB (`idb`)**, and the official **`@google/genai`** SDK.

---

## Problem Statement
Annual reviews and AI "year-in-review" recaps typically hallucinate narratives, invent mood/productivity scores, blur correlation with causation, and expose private records inside shareable summaries.

## Proposed Solution
**ANVAY** anchors every insight, turning point, blind spot, conversational answer, future plan, and public story to **application-generated stable evidence IDs** and **deterministic TypeScript calculations** — featuring **AI Courtroom** as its signature innovation, letting users cross-examine and revise AI conclusions with real counter-evidence.

---

## Key Features
1. **Overview & Editorial Landing Hero** — Warm Ivory & Forest Emerald editorial workspace with Light/Dark modes, *"Your Year in One Line"* banner, annual snapshot KPIs, validated Insights, and Intention vs Reality comparisons.
2. **Intelligent Evidence Vault** — Import CSV, JSON, ICS calendars, TXT/MD journals, project logs, team retrospectives, PDFs, images, audio, or manual memories. Automatic date extraction (`null` when missing — never invented), duplicate detection via content fingerprint, inline editing, CSV export, and **3-tier privacy (`Public | Private | Sensitive`)**.
3. **Life Fingerprint** — 6-dimension Radar Chart (relative **evidence density** — never fabricated emotional scores), interactive Year Calendar Heatmap with month drilldown, Category Distribution Donut Chart, Monthly Trend, and accessible data-table alternatives.
4. **AI Courtroom (Signature Feature)** — Versioned claims (`v1.0` → `v1.1`), Supporting vs Contradictory evidence panels, Alternative Interpretations, Limitations, **5 challenge modes** (`Disagree`, `Add Context`, `Add Counter-Evidence`, `Request Alternative`, `Reconsider`), independent Gemini re-evaluation, side-by-side Original vs Revised comparison, and full revision history.
5. **Turning Points & Butterfly Effect** — Chronological timeline + interactive keyboard-accessible SVG network graph strictly distinguishing `Correlation`, `Plausible Influence`, and `Documented Causation`.
6. **Blind Spot Detector** — Surfaces missing months, underrepresented categories, inconsistencies, and unresolved goals with *"Why it matters"* explanations and reflection prompts that save new Private evidence.
7. **Ask ANVAY** — Conversational Q&A using **Gemini function calling** over deterministic TypeScript ledger tools (`get_monthly_totals`, `get_category_counts`, `get_date_range_summary`, `lookup_evidence`), prompt relevance selection, clickable citations, and uncertainty disclosures.
8. **Future Architect & Alternate Futures** — 3 ranked Strategic Priorities (Accept/Reject), tabbed Q1–Q4 Roadmap / Action Plans / Weekly Habits / Success Metrics / Obstacles & Contingencies, `.ics` calendar export, and hypothetical non-prediction scenarios.
9. **Story Studio (Life Wrapped) & Privacy Firewall** — 8-slide animated presentation deck with Letter to Future Self, slide exclude/restore, Export Preview, `.txt` / `.md` downloads, Print-to-PDF, and a **server-side Privacy Firewall** blocking both `Private` and `Sensitive` records (and derived insights/plans) before calling Gemini.

---

## Architecture
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/EVALUATION_MAPPING.md](docs/EVALUATION_MAPPING.md) for full details.

- **Client:** React 19 + `next/dynamic` lazy-loaded visualizations + IndexedDB local persistence (`idb`).
- **Server API Routes (`app/api/`):** `status`, `ingest`, `analyze` (cached by content hash), `courtroom`, `ask` (function calling), `plan`, `alternate-futures`, and `story` (Privacy Firewall).
- **Gemini Integration:** Official `@google/genai@^3.12.0` SDK running strictly server-side using `GEMINI_API_KEY` and `GEMINI_MODEL`, with Zod v4 `toJSONSchema` (bounds stripped for Gemini constrained decoding; full bounds enforced post-response via Zod).

## Technology Stack
- **Framework:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `^5` (`strict: true`)
- **AI:** `@google/genai@^3.12.0` (`gemini-3.5-flash-lite` default)
- **Validation & Parsing:** `zod@^4.6.7`, `papaparse@^5.7.2`
- **UI & Charts:** Tailwind CSS `4.3.3`, `lucide-react`, `recharts@^3.11.3`, `Newsreader` + `Inter` + `JetBrains Mono`
- **Persistence & Testing:** `idb@^8.0.4`, `vitest@^5.1.2`, `@playwright/test@^1.66.1`

---

## Installation & Local Setup

```bash
npm install
```
*(On Windows PowerShell where `npm.ps1` may be blocked, use `npm.cmd`.)*

Copy `.env.example` to `.env.local` and supply your own Google AI Studio API key:

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
ANVAY_RATE_LIMIT_PER_MINUTE=20
ANVAY_GEMINI_TIMEOUT_MS=45000
```

Start locally:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Testing & Verification Commands

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest run (unit & integration tests)
npm run build       # next build (production build)
npm run test:e2e    # playwright test (requires: npx playwright install chromium)
```

---

## Security & Accessibility Highlights
- **Security:** Server-only API key, Zod v4 validation on all routes/outputs, `<untrusted_data>` prompt-injection fencing, `1.5 MB` JSON / `5–8 MB` upload limits, per-IP rate limiting, HTTP security headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), secret redaction (`AIza…` and `AQ.…`), consent gate with separate `Sensitive` opt-in, server-side Privacy Firewall, zero `dangerouslySetInnerHTML`, zero committed secrets.
- **Accessibility:** Semantic landmarks, skip-to-content link, modal focus trapping & restoration, keyboard-accessible Butterfly Effect SVG nodes, chart data-table alternatives, ARIA live regions, visible focus rings, reduced-motion support, and high-contrast light/dark modes.

## Known Limitations
- **In-memory rate limiter & analysis cache:** Suitable for single-node/local deployments; swap to Redis/Upstash for multi-instance production scaling.
- **Playwright Chromium:** E2E test suite is authored in `tests/e2e/anvay.spec.ts` (mocking APIs strictly in tests); install Chromium once with `npx playwright install chromium` to run locally.
- **Active API key validity:** Ensure `.env.local` holds an active, unrevoked Google AI Studio key; if revoked/invalid, all AI routes honestly return HTTP `401 GEMINI_AUTH_ERROR` (never silent mock output).
