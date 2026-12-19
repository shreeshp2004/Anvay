import { NextResponse } from "next/server";
import {
  GeminiServiceError,
  getGeminiModelName,
  isGeminiConfigured,
  listAvailableGeminiModels,
} from "@/lib/gemini";

export async function GET(request: Request) {
  const configured = isGeminiConfigured();
  const model = getGeminiModelName();
  const url = new URL(request.url);
  const shouldVerify = url.searchParams.get("verify") === "true";

  if (!configured) {
    return NextResponse.json({
      configured: false,
      model,
      message:
        "GEMINI_API_KEY is not set on the server. Add GEMINI_API_KEY to .env.local to enable live Gemini analysis.",
    });
  }

  if (!shouldVerify) {
    return NextResponse.json({
      configured: true,
      model,
      message: `Gemini API key configured server-side (model: ${model}).`,
    });
  }

  try {
    const availableModels = await listAvailableGeminiModels();
    const modelAvailable = availableModels.some(
      (m) => m === model || m.startsWith(`${model}-`)
    );
    return NextResponse.json({
      configured: true,
      model,
      modelAvailable,
      availableModels,
      message: modelAvailable
        ? `Verified model "${model}" is available to your API key.`
        : `Connected to Gemini API, but "${model}" was not in the first ${availableModels.length} returned models. You can update GEMINI_MODEL in .env.local.`,
    });
  } catch (err) {
    const message =
      err instanceof GeminiServiceError
        ? err.message
        : "Unable to verify Gemini model availability right now.";
    return NextResponse.json(
      { configured: true, model, modelAvailable: false, error: message },
      { status: err instanceof GeminiServiceError ? err.status : 502 }
    );
  }
}
