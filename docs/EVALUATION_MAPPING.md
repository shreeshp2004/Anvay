# ANVAY — Official Evaluation Criteria Mapping

This document maps the six judging criteria directly to implemented source files and verifiable engineering decisions.

---

## 1. Code Quality
- **TypeScript strict mode** (`"strict": true`) enforced in [tsconfig.json](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/tsconfig.json) with zero `any` types across `app/`, `components/`, and `lib/`.
- **Clean separation of concerns:**
  - Types: [lib/types.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/types.ts)
  - Zod v4 schemas & Gemini JSON Schema adapter: [lib/schemas.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/schemas.ts)
  - Gemini SDK client, error normalization & tool-calling loop: [lib/gemini.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/gemini.ts)
  - Deterministic parsing, stats, citations, Privacy Firewall, ICS/exports: [lib/evidence-utils.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/evidence-utils.ts), [lib/parsers.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/parsers.ts)
  - Efficiency helpers: [lib/context-selector.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/context-selector.ts), [lib/analysis-cache.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/analysis-cache.ts)
  - Security helpers: [lib/security.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/security.ts)
  - Client IndexedDB persistence: [lib/db.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/db.ts)
  - Presentation screens: `components/sections/*`
- **Consistent error handling:** `normalizeGeminiError()` converts SDK errors (including nested JSON HTTP payloads) into typed `GeminiServiceError` codes (`GEMINI_NOT_CONFIGURED`, `GEMINI_AUTH_ERROR`, `GEMINI_MODEL_NOT_FOUND`, `GEMINI_RATE_LIMITED`, `GEMINI_TIMEOUT`, `GEMINI_INVALID_OUTPUT`).
- **Dead code removed:** Removed obsolete `TimelineSection.tsx` once superseded by `LifeFingerprintSection` + `TurningPointsSection`.
- **Verified checks:** `npm run typecheck` (`0` errors), `npm run lint` (`0` errors, `0` warnings), `npm run build` (clean Turbopack build).

## 2. Security
- **Server-only credentials:** `GEMINI_API_KEY` is read solely inside [lib/gemini.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/gemini.ts); never exposed in client components or returned by `/api/status`.
- **Request & response validation:** Every API endpoint validates request payloads and Gemini outputs using Zod v4 schemas ([lib/schemas.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/schemas.ts)).
- **Prompt injection defense:** `wrapUntrustedData()` fences user/uploaded content in `<untrusted_data>` tags and defangs closing/system tags (`PROMPT_INJECTION_DEFENSE` in [lib/security.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/security.ts)).
- **Upload & payload limits:** File extension allowlist + size caps (`5 MB` text/structured, `8 MB` media, max `10` files, `250` CSV rows) in [lib/parsers.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/parsers.ts), plus `checkJsonBodySize()` (`1.5 MB` → HTTP `413`) in [lib/security.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/security.ts).
- **Rate limiting:** Sliding-window per-IP limiter (`checkRateLimit()`) on every mutating AI endpoint.
- **Secret redaction & safe logging:** `redactSecrets()` scrubs both `AIza…` and `AQ.…` key formats. Zero `console.log` calls emit private evidence.
- **Three-tier Privacy Firewall:** `applyPrivacyFirewall()` in [lib/evidence-utils.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/evidence-utils.ts) enforces `public | private | sensitive` server-side in [app/api/story/route.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/app/api/story/route.ts) **before** calling Gemini, excluding private/sensitive evidence and derived insights/plans.
- **Consent gate:** [ConsentModal.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/modals/ConsentModal.tsx) requires explicit confirmation (and a separate opt-in checkbox for `sensitive` records) before transmitting personal data to Gemini.
- **HTTP security headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` in [next.config.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/next.config.ts).
- **No unsafe HTML:** Zero usage of `dangerouslySetInnerHTML`.

## 3. Efficiency
- **Relevant context selection:** `selectRelevantEvidence()` ([lib/context-selector.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/context-selector.ts)) ranks records by keyword, month, category, and pinned citations (`alwaysIncludeIds`) so Ask ANVAY (`maxRecords: 35`) and AI Courtroom (`maxRecords: 40`) avoid sending the entire dataset on every prompt while deterministic `runLedgerTool()` functions query the full ledger locally.
- **Content-hash analysis caching:** `AnalysisCache` ([lib/analysis-cache.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/analysis-cache.ts)) caches identical `/api/analyze` results (bounded LRU, 10-min TTL, `X-Anvay-Cache: HIT/MISS`) and automatically invalidates whenever any record's text, date, category, or privacy changes.
- **Code splitting / lazy loading:** Heavy modules (`LifeFingerprintSection`, `TurningPointsSection`, `ButterflyEffectSection`, `FutureSection`, `StorySection`) load via `next/dynamic` in [AnvayApp.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/AnvayApp.tsx).
- **Duplicate request prevention & cancellation:** In-flight `isAnalyzing` guard + `AbortController` cancellation in [AnvayApp.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/AnvayApp.tsx).
- **Bounded retries & timeouts:** `callWithRetry()` in [lib/gemini.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/lib/gemini.ts) caps retries (`2`) on transient errors only with configurable timeout (`ANVAY_GEMINI_TIMEOUT_MS`).
- **Repository footprint:** `< 1 MB` of source files (zero `node_modules`, `.next`, or `.env*` files tracked).

## 4. Testing
- **Vitest unit test suites:**
  - [tests/unit/core.test.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/tests/unit/core.test.ts) — CSV/ICS/JSON/TXT parsing, strict date handling, citation validation, deduplication, Life Fingerprint density, Privacy Firewall (`private` + `sensitive`), error normalization, secret redaction, deterministic ledger tools, `.ics` & `.md`/`.txt` exports.
  - [tests/unit/competition.test.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/tests/unit/competition.test.ts) — `selectRelevantEvidence`, `AnalysisCache` invalidation & TTL/LRU eviction, `413` body-size check, rate limiting, prompt-injection defanging, Courtroom & Future Architect Zod schemas.
- **Playwright E2E & Accessibility (`npm.cmd run test:e2e`):** `3/3` Chromium tests passed (`6.2s`) in [tests/e2e/anvay.spec.ts](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/tests/e2e/anvay.spec.ts) — covers demo import, consent dialog, analysis, citation drawer inspection, AI Courtroom challenge/revision, Future Architect action completion, Story Studio Privacy Firewall & slide deck, CSV upload, `503` API error recovery (no fake output), responsive mobile/tablet nav, and `@axe-core/playwright` WCAG 2.2 AA scans (`0` critical/serious violations after fixing `#evidence-file-input` label and light-mode `--text-muted` contrast from `4.38:1` to `> 6.4:1`).
- **Live Gemini API Verification (`gemini-3.5-flash-lite`):** All 7 routes + `/api/status?verify=true` passed live HTTP `200`: `/api/ingest` (`useAi=true`), `/api/analyze` (cache MISS `4427ms` → HIT `17ms`, `rejectedCitations: 0`, sensitive record excluded), `/api/courtroom` (`verdict: "revised"`), `/api/ask` (deterministic `get_monthly_totals` function calling), `/api/plan` (3 priorities / 4 quarters / 3 plans), `/api/alternate-futures` (`isPrediction: false`), and `/api/story` (`sensitiveBlocked: 1`, zero leakage).
- **Vitest Unit Tests (`npm.cmd test`):** `26/26` passed across `2` test files (`1.12s`), including CSV formula injection neutralization (`sanitizeCsvCell`) and scoped cache-key isolation.

## 5. Accessibility (WCAG 2.2 AA Targets)
- **Semantic HTML & landmarks:** `<aside>`, `<nav aria-label>`, `<header>`, `<main id="main-content">`, `<table>`, `<ol>`, `<article>`, skip-to-content link.
- **Dialog focus management:** [ConsentModal.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/modals/ConsentModal.tsx) implements initial focus, Tab/Shift+Tab focus trapping, Escape dismissal, and focus restoration; [EvidenceDrawer.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/modals/EvidenceDrawer.tsx) restores focus on close.
- **Keyboard-accessible visualizations:** Butterfly Effect SVG nodes support `role="button"`, `tabIndex={0}`, and Enter/Space activation ([ButterflyEffectSection.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/sections/ButterflyEffectSection.tsx)).
- **Data table alternatives for charts:** Collapsible semantic monthly counts/spend `<table>` inside [LifeFingerprintSection.tsx](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/components/sections/LifeFingerprintSection.tsx).
- **Live regions & reduced motion:** `role="status"` / `aria-live="polite"` processing banners & toasts, `role="alert"` error banners, visible `:focus-visible` emerald outline, and `@media (prefers-reduced-motion: reduce)` in [globals.css](file:///d:/Sheeeeeeeeeeeeeeesh/Anvay/app/globals.css).
- **High-contrast editorial palette:** Warm ivory (`#f5f2eb`) / deep charcoal (`#0f1513`) light & dark modes with restrained forest emerald & amber accents.

## 6. Problem Statement Alignment
- Supports real personal & team evidence ingestion (CSV, JSON, ICS, TXT, MD, PDF, images, audio, manual memories, pasted retrospectives).
- Every AI insight cites validated ledger IDs; fabricated IDs are stripped.
- **Signature Innovation — AI Courtroom:** Full loop from Gemini claim → supporting/contradictory excerpts → 5 challenge modes (`Disagree`, `Add Context`, `Add Counter-Evidence`, `Request Alternative`, `Reconsider`) → independent Gemini re-evaluation → side-by-side Original vs Revised comparison + versioned revision history.
- Explicit uncertainty disclosures, correlation vs. causation labeling, Blind Spot Detector (never assuming missing records mean nothing happened), Ask ANVAY deterministic function calling, Future Architect Q1–Q4 roadmap, and Privacy-Firewall-enforced Life Wrapped Story Studio.
