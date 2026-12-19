# ANVAY — Official Submission Checklist

- [ ] **GitHub Visibility:** Confirm repository is set to **Public** before final submission (wait for explicit authorization before pushing).
- [x] **Repository Size < 10 MB:** Current candidate source footprint is **~0.76 MB** (`< 10%` of the 10 MB limit).
- [x] **No Secrets Committed:** `.env*` ignored in `.gitignore`; automated secret scan returned `CLEAN` (zero `AQ.*` or `AIza*` keys in tracked files or `.next/static`).
- [ ] **Rotate Chat-Shared Key:** Before submitting publicly, ensure the Google AI Studio API key used locally is kept strictly in `.env.local` (never pasted in docs/PRs/videos) and rotated if shared in chat/screenshots.
- [x] **Code Quality:** `npm.cmd run typecheck` (`0` errors), `npm.cmd run lint` (`0` errors, `0` warnings), zero `any`, zero dead `TimelineSection.tsx`.
- [x] **Security Hardening:** Server-side `GEMINI_API_KEY`, Zod v4 schemas, prompt-injection fencing (`<untrusted_data>`), `1.5 MB` payload limits, rate limiting, HTTP security headers, CSV formula injection sanitization (`sanitizeCsvCell`), scoped analysis cache keys, 3-tier Privacy Firewall (`public | private | sensitive`).
- [x] **Live Gemini Integration Verified:** All 6 Gemini API routes (`analyze`, `courtroom`, `ask` with function calling, `plan`, `alternate-futures`, `story`) + `/api/status?verify=true` + cache HIT verified live against `gemini-3.5-flash-lite`.
- [x] **Unit Tests Passed:** `npm.cmd test` — `26/26` Vitest tests passed (`2` files, `1.12s`).
- [x] **E2E & Accessibility Tests Passed:** `npm.cmd run test:e2e` — `3/3` Playwright Chromium tests passed (`6.2s`), including automated `@axe-core/playwright` WCAG 2.2 AA scans across Landing, Overview, Evidence Vault, Life Fingerprint, Blind Spots, tablet (`768×1024`), and mobile (`390×844`) viewports (`0` critical/serious violations).
- [x] **Production Build Green:** `npm.cmd run build` passes cleanly with Turbopack.
- [x] **Documentation Ready:** `README.md`, `docs/ARCHITECTURE.md`, `docs/EVALUATION_MAPPING.md`, `docs/DEMO_SCRIPT.md`, `.env.example`.
- [ ] **Demo Video / Screenshots:** Record 120-second demo following `docs/DEMO_SCRIPT.md` before the **2:30 PM IST** deadline.
