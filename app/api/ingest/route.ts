import { NextResponse } from "next/server";
import type { Part } from "@google/genai";
import {
  GeminiServiceError,
  generateStructured,
} from "@/lib/gemini";
import {
  generateEvidenceId,
  normalizeDate,
} from "@/lib/evidence-utils";
import {
  MAX_FILES_PER_UPLOAD,
  getExtension,
  parseCsvToEvidence,
  parseIcsToEvidence,
  parseJsonToEvidence,
  parseTextToEvidence,
  validateUploadFile,
} from "@/lib/parsers";
import { GeminiExtractionOutputSchema } from "@/lib/schemas";
import {
  PROMPT_INJECTION_DEFENSE,
  checkRateLimit,
  safeErrorResponse,
  wrapUntrustedData,
} from "@/lib/security";
import type { Evidence, EvidenceSourceType, IngestionFileReport } from "@/lib/types";

const EXTRACTION_SYSTEM_PROMPT = `
${PROMPT_INJECTION_DEFENSE}

You are ANVAY's Evidence Ingestion Normalizer.
Extract discrete, dated factual evidence items from the provided user file or pasted text/media.
Rules:
- Preserve exact short verbatim excerpts from the source.
- NEVER invent a date. If a record has no explicit date, return date: null.
- Write strictly factual observations grounded only in the excerpt. Do NOT invent scores or psychological labels.
- Return numeric amount only when explicitly present (e.g., expenses/receipts).
- If the file is unreadable or contains no factual records, return records: [] and explain in warnings.
`.trim();

function inferSourceTypeFromExt(ext: string): EvidenceSourceType {
  if (ext === ".csv") return "csv";
  if (ext === ".json") return "json";
  if (ext === ".ics") return "ics";
  if (ext === ".pdf") return "pdf";
  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) return "image";
  if ([".mp3", ".wav", ".m4a", ".ogg"].includes(ext)) return "audio";
  return "txt";
}

function inferMimeType(file: File, ext: string): string {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  switch (ext) {
    case ".pdf":
      return "application/pdf";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".mp3":
      return "audio/mp3";
    case ".wav":
      return "audio/wav";
    case ".m4a":
      return "audio/mp4";
    case ".ogg":
      return "audio/ogg";
    default:
      return "text/plain";
  }
}

export async function POST(request: Request) {
  const rl = checkRateLimit(request);
  if (!rl.allowed) {
    return safeErrorResponse({
      status: 429,
      code: "RATE_LIMITED",
      message: `Too many requests. Retry in ${rl.retryAfterSeconds}s.`,
    });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return safeErrorResponse({
      status: 400,
      code: "INVALID_REQUEST",
      message: "Expected multipart/form-data upload payload.",
    });
  }

  const useAi = formData.get("useAi") !== "false";
  const consentConfirmed = formData.get("consentConfirmed") === "true";
  const pastedText = String(formData.get("pastedText") ?? "").trim();
  const pastedLabel =
    String(formData.get("pastedLabel") ?? "").trim() || "pasted-journal.txt";

  if (useAi && !consentConfirmed) {
    return safeErrorResponse({
      status: 403,
      code: "CONSENT_REQUIRED",
      message:
        "Explicit consent confirmation is required before sending personal data to Gemini.",
    });
  }

  const uploadedFiles = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size >= 0);

  if (uploadedFiles.length === 0 && !pastedText) {
    return safeErrorResponse({
      status: 400,
      code: "EMPTY_UPLOAD",
      message: "Upload at least one file or paste journal text to ingest.",
    });
  }

  if (uploadedFiles.length > MAX_FILES_PER_UPLOAD) {
    return safeErrorResponse({
      status: 400,
      code: "TOO_MANY_FILES",
      message: `Maximum ${MAX_FILES_PER_UPLOAD} files per upload batch.`,
    });
  }

  const evidence: Evidence[] = [];
  const reports: IngestionFileReport[] = [];

  for (const file of uploadedFiles) {
    const validation = validateUploadFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!validation.ok) {
      reports.push({
        fileName: file.name,
        status: "error",
        recordsExtracted: 0,
        usedAi: false,
        error: validation.error,
      });
      continue;
    }

    const ext = getExtension(file.name);
    const sourceType = inferSourceTypeFromExt(ext);

    try {
      if (validation.kind === "structured") {
        const text = await file.text();
        const parsed =
          ext === ".csv"
            ? parseCsvToEvidence(text, file.name)
            : ext === ".json"
              ? parseJsonToEvidence(text, file.name)
              : parseIcsToEvidence(text, file.name);

        if (parsed.error && parsed.records.length === 0) {
          reports.push({
            fileName: file.name,
            status: "error",
            recordsExtracted: 0,
            usedAi: false,
            error: parsed.error,
            warnings: parsed.warnings,
          });
        } else {
          evidence.push(...parsed.records);
          reports.push({
            fileName: file.name,
            status: parsed.warnings.length > 0 ? "partial" : "success",
            recordsExtracted: parsed.records.length,
            usedAi: false,
            warnings: parsed.warnings,
          });
        }
        continue;
      }

      if (validation.kind === "text") {
        const text = await file.text();
        if (!useAi) {
          const parsed = parseTextToEvidence(text, file.name, sourceType);
          if (parsed.error && parsed.records.length === 0) {
            reports.push({
              fileName: file.name,
              status: "error",
              recordsExtracted: 0,
              usedAi: false,
              error: parsed.error,
            });
          } else {
            evidence.push(...parsed.records);
            reports.push({
              fileName: file.name,
              status: "success",
              recordsExtracted: parsed.records.length,
              usedAi: false,
            });
          }
          continue;
        }

        const { data } = await generateStructured({
          systemInstruction: EXTRACTION_SYSTEM_PROMPT,
          contents: [
            {
              text: `Extract dated factual evidence records from this uploaded file (${file.name}).\n${wrapUntrustedData(file.name, text.slice(0, 30_000))}`,
            },
          ],
          schema: GeminiExtractionOutputSchema,
          temperature: 0.1,
        });

        const extracted = data.records.map((rec, idx) => {
          const date = normalizeDate(rec.date);
          return {
            id: generateEvidenceId(file.name, date, rec.excerpt, idx),
            source: file.name,
            date,
            category: rec.category.trim() || "Journal",
            excerpt: rec.excerpt.trim().slice(0, 2000),
            observation: rec.observation.trim().slice(0, 1000),
            isPrivate: true, // Default strictly to private for public sharing
            verified: false,
            sourceType,
            ...(typeof rec.amount === "number" ? { amount: rec.amount } : {}),
            ...(rec.currency ? { currency: rec.currency } : {}),
            createdAt: new Date().toISOString(),
          } satisfies Evidence;
        });

        evidence.push(...extracted);
        reports.push({
          fileName: file.name,
          status:
            extracted.length === 0
              ? "error"
              : data.warnings?.length
                ? "partial"
                : "success",
          recordsExtracted: extracted.length,
          usedAi: true,
          warnings: data.warnings,
          ...(extracted.length === 0
            ? { error: "No extractable evidence records found in file." }
            : {}),
        });
        continue;
      }

      // Multimodal files (PDF, images, audio) require Gemini AI extraction
      if (!useAi) {
        reports.push({
          fileName: file.name,
          status: "error",
          recordsExtracted: 0,
          usedAi: false,
          error:
            "PDF, image, and audio files require Gemini multimodal extraction. Enable AI extraction with consent.",
        });
        continue;
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const base64 = buffer.toString("base64");
      const mimeType = inferMimeType(file, ext);

      const parts: Part[] = [
        {
          text: `Inspect this uploaded ${sourceType} file named "${file.name}". Extract discrete factual evidence records with verbatim excerpts (or accurate transcript snippets for audio). Preserve explicit dates only (YYYY-MM-DD) or null if absent. Do not invent facts or scores.`,
        },
        {
          inlineData: {
            mimeType,
            data: base64,
          },
        },
      ];

      const { data } = await generateStructured({
        systemInstruction: EXTRACTION_SYSTEM_PROMPT,
        contents: parts,
        schema: GeminiExtractionOutputSchema,
        temperature: 0.1,
      });

      const extracted = data.records.map((rec, idx) => {
        const date = normalizeDate(rec.date);
        return {
          id: generateEvidenceId(file.name, date, rec.excerpt, idx),
          source: file.name,
          date,
          category: rec.category.trim() || "Personal",
          excerpt: rec.excerpt.trim().slice(0, 2000),
          observation: rec.observation.trim().slice(0, 1000),
          isPrivate: true,
          verified: false,
          sourceType,
          ...(typeof rec.amount === "number" ? { amount: rec.amount } : {}),
          ...(rec.currency ? { currency: rec.currency } : {}),
          createdAt: new Date().toISOString(),
        } satisfies Evidence;
      });

      evidence.push(...extracted);
      reports.push({
        fileName: file.name,
        status:
          extracted.length === 0
            ? "error"
            : data.warnings?.length
              ? "partial"
              : "success",
        recordsExtracted: extracted.length,
        usedAi: true,
        warnings: data.warnings,
        ...(extracted.length === 0
          ? { error: "No extractable records found in media file." }
          : {}),
      });
    } catch (err) {
      if (err instanceof GeminiServiceError && err.code === "GEMINI_NOT_CONFIGURED") {
        return safeErrorResponse({
          status: 503,
          code: err.code,
          message: err.message,
        });
      }
      reports.push({
        fileName: file.name,
        status: "error",
        recordsExtracted: 0,
        usedAi: useAi,
        error:
          err instanceof Error
            ? err.message.slice(0, 240)
            : "Failed to process file.",
      });
    }
  }

  // Handle pasted journal text if provided
  if (pastedText) {
    if (!useAi) {
      const parsed = parseTextToEvidence(pastedText, pastedLabel, "journal");
      if (parsed.error && parsed.records.length === 0) {
        reports.push({
          fileName: pastedLabel,
          status: "error",
          recordsExtracted: 0,
          usedAi: false,
          error: parsed.error,
        });
      } else {
        evidence.push(...parsed.records);
        reports.push({
          fileName: pastedLabel,
          status: "success",
          recordsExtracted: parsed.records.length,
          usedAi: false,
        });
      }
    } else {
      try {
        const { data } = await generateStructured({
          systemInstruction: EXTRACTION_SYSTEM_PROMPT,
          contents: [
            {
              text: `Extract dated factual evidence records from this pasted journal text.\n${wrapUntrustedData(pastedLabel, pastedText.slice(0, 25_000))}`,
            },
          ],
          schema: GeminiExtractionOutputSchema,
          temperature: 0.1,
        });

        const extracted = data.records.map((rec, idx) => {
          const date = normalizeDate(rec.date);
          return {
            id: generateEvidenceId(pastedLabel, date, rec.excerpt, idx),
            source: pastedLabel,
            date,
            category: rec.category.trim() || "Journal",
            excerpt: rec.excerpt.trim().slice(0, 2000),
            observation: rec.observation.trim().slice(0, 1000),
            isPrivate: true,
            verified: false,
            sourceType: "journal",
            ...(typeof rec.amount === "number" ? { amount: rec.amount } : {}),
            ...(rec.currency ? { currency: rec.currency } : {}),
            createdAt: new Date().toISOString(),
          } satisfies Evidence;
        });

        evidence.push(...extracted);
        reports.push({
          fileName: pastedLabel,
          status: extracted.length > 0 ? "success" : "error",
          recordsExtracted: extracted.length,
          usedAi: true,
          warnings: data.warnings,
          ...(extracted.length === 0
            ? { error: "No extractable records found in pasted text." }
            : {}),
        });
      } catch (err) {
        if (err instanceof GeminiServiceError && err.code === "GEMINI_NOT_CONFIGURED") {
          return safeErrorResponse({
            status: 503,
            code: err.code,
            message: err.message,
          });
        }
        reports.push({
          fileName: pastedLabel,
          status: "error",
          recordsExtracted: 0,
          usedAi: true,
          error:
            err instanceof Error
              ? err.message.slice(0, 240)
              : "Failed to normalize pasted text.",
        });
      }
    }
  }

  return NextResponse.json({
    evidence,
    reports,
  });
}
