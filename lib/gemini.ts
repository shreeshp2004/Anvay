import {
  GoogleGenAI,
  type Content,
  type FunctionDeclaration,
  type Part,
} from "@google/genai";
import { z } from "zod";
import { toGeminiJsonSchema } from "./schemas";
import { runLedgerTool } from "./evidence-utils";
import type { Evidence, ToolCallTrace } from "./types";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export class GeminiServiceError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "GEMINI_NOT_CONFIGURED"
      | "GEMINI_AUTH_ERROR"
      | "GEMINI_MODEL_NOT_FOUND"
      | "GEMINI_RATE_LIMITED"
      | "GEMINI_TIMEOUT"
      | "GEMINI_API_ERROR"
      | "GEMINI_INVALID_OUTPUT",
    public readonly status: number = 502
  ) {
    super(message);
    this.name = "GeminiServiceError";
  }
}

export function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED]")
    .replace(/AQ\.[0-9A-Za-z\-_\.]{16,}/g, "[REDACTED]");
}

/**
 * Convert raw @google/genai SDK errors (which often embed JSON bodies) into clean,
 * actionable, secret-free GeminiServiceError instances.
 */
export function normalizeGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  let status =
    typeof err === "object" && err !== null
      ? Number((err as { status?: number }).status) || 0
      : 0;
  let message =
    err instanceof Error ? err.message : "Unknown Gemini API error";

  // Extract nested JSON message if SDK wrapped the HTTP response body
  const jsonStart = message.indexOf("{");
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(message.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed.error?.code && !status) status = parsed.error.code;
      if (parsed.error?.message) message = parsed.error.message;
    } catch {
      // Keep original message if not valid JSON
    }
  }

  const safeMsg = redactSecrets(message).slice(0, 260);
  const lower = safeMsg.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api key not valid") ||
    lower.includes("unauthenticated") ||
    lower.includes("access_token_type_unsupported")
  ) {
    return new GeminiServiceError(
      "Gemini API key was rejected or revoked (401). Update GEMINI_API_KEY in .env.local with a valid Google AI Studio key and restart the server.",
      "GEMINI_AUTH_ERROR",
      401
    );
  }

  if (status === 404 || lower.includes("no longer available")) {
    return new GeminiServiceError(
      `Configured model "${getGeminiModelName()}" is unavailable (404). Set GEMINI_MODEL in .env.local (e.g. gemini-3.5-flash-lite) and restart. (${safeMsg})`,
      "GEMINI_MODEL_NOT_FOUND",
      404
    );
  }

  if (status === 429 || lower.includes("quota") || lower.includes("rate limit")) {
    return new GeminiServiceError(
      `Gemini rate limit or quota reached (429). Wait briefly and retry. (${safeMsg})`,
      "GEMINI_RATE_LIMITED",
      429
    );
  }

  if (status === 503 || lower.includes("high demand")) {
    return new GeminiServiceError(
      `Gemini model "${getGeminiModelName()}" is temporarily overloaded (503). Retry shortly or switch GEMINI_MODEL to gemini-3.5-flash-lite / gemini-3.1-flash-lite.`,
      "GEMINI_API_ERROR",
      503
    );
  }

  return new GeminiServiceError(
    `Gemini API error: ${safeMsg}`,
    "GEMINI_API_ERROR",
    status >= 400 && status < 600 ? status : 502
  );
}

export function getGeminiModelName(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

function getTimeoutMs(): number {
  const raw = Number(process.env.ANVAY_GEMINI_TIMEOUT_MS ?? "45000");
  return Number.isFinite(raw) && raw >= 5000 ? raw : 45000;
}

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new GeminiServiceError(
      "GEMINI_API_KEY is not configured on the server. Add it to .env.local and restart the dev server.",
      "GEMINI_NOT_CONFIGURED",
      503
    );
  }
  return new GoogleGenAI({ apiKey });
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new GeminiServiceError(
              `Gemini request timed out after ${Math.round(ms / 1000)}s.`,
              "GEMINI_TIMEOUT",
              504
            )
          );
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: number }).status;
  if (status === 429 || status === 503 || status === 500) return true;
  const msg = String((err as { message?: string }).message ?? "").toLowerCase();
  return (
    msg.includes("rate limit") ||
    msg.includes("temporarily unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("fetch failed")
  );
}

/**
 * Bounded retry wrapper (max 2 retries on transient errors only).
 */
async function callWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  const maxRetries = 2;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await withTimeout(fn(), getTimeoutMs());
    } catch (err) {
      lastError = err;
      if (err instanceof GeminiServiceError && err.code !== "GEMINI_API_ERROR") {
        throw err;
      }
      if (attempt < maxRetries && isTransientError(err)) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      break;
    }
  }
  throw normalizeGeminiError(lastError);
}

/**
 * Parse JSON safely from a Gemini response (strips optional markdown fences).
 */
export function parseAndValidateJson<T>(
  rawText: string | undefined,
  schema: z.ZodType<T>
): T {
  if (!rawText || !rawText.trim()) {
    throw new GeminiServiceError(
      "Gemini returned an empty response.",
      "GEMINI_INVALID_OUTPUT",
      502
    );
  }
  let cleaned = rawText.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(cleaned);
  if (fenceMatch) cleaned = fenceMatch[1].trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new GeminiServiceError(
      "Gemini returned invalid JSON that failed structured parsing.",
      "GEMINI_INVALID_OUTPUT",
      502
    );
  }

  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    const issueSummary = validated.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new GeminiServiceError(
      `Gemini response failed schema validation (${issueSummary}).`,
      "GEMINI_INVALID_OUTPUT",
      502
    );
  }
  return validated.data;
}

/**
 * Execute a structured JSON call via @google/genai `ai.models.generateContent`.
 */
export async function generateStructured<T>(params: {
  systemInstruction: string;
  contents: string | Part[] | Content[];
  schema: z.ZodType<T>;
  temperature?: number;
  model?: string;
}): Promise<{ data: T; model: string }> {
  const ai = createGeminiClient();
  const model = params.model ?? getGeminiModelName();
  const jsonSchema = toGeminiJsonSchema(params.schema);

  const response = await callWithRetry(() =>
    ai.models.generateContent({
      model,
      contents: params.contents,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: params.temperature ?? 0.2,
      },
    })
  );

  const data = parseAndValidateJson(response.text, params.schema);
  return { data, model };
}

/**
 * List available models safely for status/availability verification.
 */
export async function listAvailableGeminiModels(): Promise<string[]> {
  const ai = createGeminiClient();
  const pager = await withTimeout(ai.models.list(), 15_000);
  const models: string[] = [];
  for await (const model of pager) {
    if (model.name) {
      models.push(model.name.replace(/^models\//, ""));
    }
    if (models.length >= 25) break;
  }
  return models;
}

const ASK_LEDGER_TOOLS: FunctionDeclaration[] = [
  {
    name: "get_monthly_totals",
    description:
      "Deterministic TypeScript calculation of record counts, public/private counts, expense totals, and missing months across the year. Always call this for monthly or coverage questions.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        month: {
          type: "string",
          description: "Optional YYYY-MM filter (e.g. 2026-04).",
        },
      },
    },
  },
  {
    name: "get_category_counts",
    description:
      "Deterministic count of evidence records grouped by category, plus low-evidence categories and total recorded expenses.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category substring filter.",
        },
      },
    },
  },
  {
    name: "get_date_range_summary",
    description:
      "Deterministic summary of earliest/latest date, dated vs undated counts, verified counts, and public vs private counts.",
    parametersJsonSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "lookup_evidence",
    description:
      "Search the actual evidence ledger by keyword, category, month (YYYY-MM), or explicit evidence IDs.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keyword to search in excerpts/observations." },
        category: { type: "string", description: "Exact category filter." },
        month: { type: "string", description: "YYYY-MM month prefix." },
        ids: {
          type: "array",
          items: { type: "string" },
          description: "Specific evidence IDs to fetch.",
        },
      },
    },
  },
];

/**
 * Ask ANVAY multi-turn function-calling loop using deterministic TypeScript ledger tools,
 * finishing with a strictly Zod-validated structured JSON answer.
 */
export async function generateGroundedAnswerWithTools<T>(params: {
  systemInstruction: string;
  userPrompt: string;
  evidence: Evidence[];
  schema: z.ZodType<T>;
}): Promise<{ data: T; model: string; toolTraces: ToolCallTrace[] }> {
  const ai = createGeminiClient();
  const model = getGeminiModelName();
  const jsonSchema = toGeminiJsonSchema(params.schema);
  const toolTraces: ToolCallTrace[] = [];

  const contents: Content[] = [
    { role: "user", parts: [{ text: params.userPrompt }] },
  ];

  // Up to 3 tool-calling hops so Gemini can inspect exact numbers/records deterministically
  for (let step = 0; step < 3; step++) {
    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: params.systemInstruction,
          tools: [{ functionDeclarations: ASK_LEDGER_TOOLS }],
          temperature: 0.2,
        },
      })
    );

    const calls = response.functionCalls ?? [];
    if (calls.length === 0) {
      // No more tool calls; perform final structured JSON formatting pass if needed
      break;
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    } else {
      contents.push({
        role: "model",
        parts: calls.map((call) => ({ functionCall: call })),
      });
    }

    const responseParts: Part[] = [];
    for (const call of calls) {
      const name = call.name ?? "";
      const args = (call.args ?? {}) as Record<string, unknown>;
      const result = runLedgerTool(params.evidence, name, args);
      const summary =
        name === "lookup_evidence"
          ? `Found ${String(result.matchCount ?? 0)} matching record(s)`
          : name === "get_monthly_totals"
            ? `Aggregated ${(result.months as unknown[] | undefined)?.length ?? 0} month bucket(s)`
            : name === "get_category_counts"
              ? `Counted ${Object.keys((result.categories as object) ?? {}).length} category bucket(s)`
              : `Summarized ${String(result.datedRecords ?? 0)} dated / ${String(result.undatedRecords ?? 0)} undated records`;

      toolTraces.push({ name, args, summary });
      responseParts.push({
        functionResponse: {
          name,
          response: result,
        },
      });
    }

    contents.push({ role: "user", parts: responseParts });
  }

  // Final structured JSON synthesis turn grounded on tool outputs
  contents.push({
    role: "user",
    parts: [
      {
        text: "Now return ONLY the final grounded answer matching the required JSON schema. Cite only real evidence IDs from the ledger or tool results. If evidence is insufficient, say so explicitly and provide a targeted followUpQuestion.",
      },
    ],
  });

  const finalResponse = await callWithRetry(() =>
    ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: 0.2,
      },
    })
  );

  const data = parseAndValidateJson(finalResponse.text, params.schema);
  return { data, model, toolTraces };
}
