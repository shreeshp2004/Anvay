# ANVAY Architecture

## High-Level Data Flow

```text
Browser (React 19 + IndexedDB via idb)
  ├── Local structured parsing preview (Papa Parse CSV, JSON, ICS, TXT)
  ├── Consent Gate before any Gemini API call
  └── Server API Routes (Next.js App Router, Node.js runtime)
        ├── Rate limiter + Zod v4 request validation + <untrusted_data> fencing
        ├── /api/status            (safe config & optional model list check)
        ├── /api/ingest            (structured + Gemini multimodal extraction)
        ├── /api/analyze           (Annual Intelligence + Intentions + Missing Chapters)
        ├── /api/courtroom         (independent skeptical verification pass)
        ├── /api/ask               (Gemini function calling over deterministic TS tools)
        ├── /api/plan              (30d / 90d / annual plans from accepted/revised insights)
        ├── /api/alternate-futures (hypothetical scenarios, isPrediction: false)
        └── /api/story             (SERVER-SIDE Privacy Firewall -> Gemini narrative)
              └── Official @google/genai SDK (GEMINI_API_KEY + GEMINI_MODEL)
                    └── Zod v4 response validation + citation ledger verification
```

## Epistemic Guarantees

1. **Application-controlled IDs:** `generateEvidenceId()` creates stable deterministic IDs (`EV-<SLUG>-<HASH>`). Models never invent IDs.
2. **Strict Citation Validation:** `validateEvidenceReferences()` compares every model-emitted ID against the real ledger `Set<string>`. Fabricated citations are stripped and counted in `rejectedCitationsCount`. Insights with zero valid supporting IDs are dropped.
3. **No Invented Dates:** `normalizeDate()` accepts only explicit, unambiguous calendar dates (`YYYY-MM-DD`, ISO timestamps, ICS `YYYYMMDD`, `YYYY/MM/DD`, or month-name dates with 4-digit year). Ambiguous or missing dates remain `null`.
4. **No Fabricated Scores:** All charts and tool answers (`computeDatasetStats`, `runLedgerTool`) compute exact counts and recorded numeric sums in TypeScript. No mood, productivity, energy, or psychological scores are ever synthesized.

## Privacy Firewall Enforcement

In both client pre-filtering (defense in depth) and authoritatively inside `POST /api/story`:

1. `evidence` is filtered to records where `isPrivate === false` AND `id` is in `approvedEvidenceIds`.
2. `insights` are dropped if `status === "rejected"`, if they have zero evidence references, or if **any** supporting or contradictory reference ID is not in the approved public evidence set.
3. `plans` are dropped if any `evidenceId` or `insightId` is outside the approved public sets.
4. Only cleared records are serialized into the Gemini prompt; private records, private summaries, and private Ask ANVAY history are never included.

## SDK & Zod Compatibility Notes

- Uses `@google/genai` v3.12+ `ai.models.generateContent()` with `responseMimeType: "application/json"`, `responseJsonSchema`, `systemInstruction`, inline base64 multimodal `inlineData`, and `tools: [{ functionDeclarations }]`.
- Uses Zod v4's built-in `z.toJSONSchema(schema, { target: "draft-2020-12" })` via `toGeminiJsonSchema()`, stripping `$schema` and `additionalProperties` for clean Gemini schema compatibility.
- Next.js `16.5.3` uses `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` in `next.config.ts` to avoid Windows loopback child-process IPC `EACCES` errors under `@tailwindcss/turbopack`.
