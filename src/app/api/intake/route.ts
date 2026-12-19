import {
  buildIntakeSystemPrompt,
  INTAKE_RESPONSE_JSON_SCHEMA,
  MAX_INTAKE_DESCRIPTION_CHARS,
} from "@/lib/intake/prompt";
import { parseIntakeResponse } from "@/lib/intake/schema";
import { reserveLlmBudget } from "@/lib/server/budget";
import {
  checkRateLimit,
  getClientIp,
  readPositiveIntEnv,
} from "@/lib/server/rateLimit";
import { readBoundedJson } from "@/lib/server/request";

const DEFAULT_INTAKE_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_RATE_LIMIT_PER_HOUR = 5;
const INTAKE_TIMEOUT_MS = 8_000;
const MAX_INTAKE_BODY_BYTES = 8 * 1024;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function jsonError(reason: string, status: number): Response {
  return Response.json(
    { ok: false as const, reason },
    { status, headers: NO_STORE_HEADERS },
  );
}

function isAiIntakeEnabled(): boolean {
  const raw = process.env.AI_INTAKE_ENABLED?.trim().toLowerCase();
  return raw !== "false" && raw !== "0" && raw !== "off";
}

interface GeminiResponsePayload {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function extractGeminiText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const parts = (payload as GeminiResponsePayload).candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts
    .map((part) => (typeof part?.text === "string" ? part.text : ""))
    .join("")
    .trim();
  return text.length > 0 ? text : null;
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Kill switch
    if (!isAiIntakeEnabled()) {
      return jsonError(
        "Plain-English AI intake is currently turned off. Please use the manual workload form below.",
        503,
      );
    }

    // 2. Parse bounded JSON body & length check (<= 2000 chars)
    const bodyResult = await readBoundedJson(request, MAX_INTAKE_BODY_BYTES);
    if (!bodyResult.ok) {
      return jsonError(
        bodyResult.status === 413
          ? "Request is too large. Please shorten your description."
          : "Invalid request body. Expected JSON with a description.",
        bodyResult.status,
      );
    }
    const body = bodyResult.data;

    const rawDescription =
      body && typeof body === "object" && "description" in body
        ? (body as { description?: unknown }).description
        : undefined;

    if (typeof rawDescription !== "string") {
      return jsonError("Please enter a short description of your LLM usage.", 400);
    }

    const description = rawDescription.trim();
    if (!description) {
      return jsonError("Please enter a short description of your LLM usage.", 400);
    }

    const maxChars = Math.min(
      readPositiveIntEnv(process.env.INTAKE_MAX_CHARS, MAX_INTAKE_DESCRIPTION_CHARS),
      MAX_INTAKE_DESCRIPTION_CHARS,
    );
    if (description.length > maxChars) {
      return jsonError(
        `Description is too long (maximum ${maxChars} characters).`,
        400,
      );
    }

    // 3. Per-IP hourly rate limit
    const ip = getClientIp(request);
    const hourlyLimit = readPositiveIntEnv(
      process.env.INTAKE_RATE_LIMIT_PER_HOUR,
      DEFAULT_RATE_LIMIT_PER_HOUR,
    );
    const rateLimit = await checkRateLimit({
      route: "intake",
      ip,
      limit: hourlyLimit,
      windowSeconds: 3600,
    });
    if (!rateLimit.allowed) {
      if (rateLimit.error) {
        console.error("[intake] rate-limit check failed");
        return jsonError(
          "AI intake is temporarily unavailable. Please use the manual workload form below.",
          503,
        );
      }
      return jsonError(
        "Rate limit reached for AI intake. Please wait an hour or use the manual workload form below.",
        429,
      );
    }

    // Ensure LLM credentials exist before consuming daily budget
    const apiKey = process.env.INTAKE_LLM_API_KEY?.trim();
    if (!apiKey) {
      return jsonError(
        "AI intake is not configured right now. Please use the manual workload form below.",
        503,
      );
    }

    // 4. Atomic daily spend budget reservation ($5/day hard cap)
    const budget = await reserveLlmBudget();
    if (!budget.allowed) {
      return jsonError(
        budget.reason ??
          "Daily AI intake limit reached. Please use the manual workload form below.",
        503,
      );
    }

    // 5. Gemini API call with structured JSON schema + 8s AbortController timeout
    const model = process.env.INTAKE_LLM_MODEL?.trim() || DEFAULT_INTAKE_MODEL;
    const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

    let llmResponse: Response;
    try {
      llmResponse = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildIntakeSystemPrompt() }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: description }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1200,
            thinkingConfig: { thinkingLevel: "MINIMAL" },
            responseMimeType: "application/json",
            responseSchema: INTAKE_RESPONSE_JSON_SCHEMA,
          },
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.error("[intake] upstream timeout after 8000ms");
        return jsonError(
          "AI intake timed out. Please try again or use the manual workload form below.",
          504,
        );
      }
      console.error("[intake] upstream network error");
      return jsonError(
        "AI intake is temporarily unavailable. Please use the manual workload form below.",
        502,
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!llmResponse.ok) {
      console.error(`[intake] upstream HTTP ${llmResponse.status}`);
      return jsonError(
        "AI intake is temporarily unavailable. Please use the manual workload form below.",
        502,
      );
    }

    let upstreamPayload: unknown;
    try {
      upstreamPayload = await llmResponse.json();
    } catch {
      return jsonError(
        "We couldn't read the AI response. Please use the manual workload form below.",
        502,
      );
    }

    // 6. Strict Zod validation via parseIntakeResponse
    const rawText = extractGeminiText(upstreamPayload);
    if (!rawText) {
      return jsonError(
        "We couldn't turn that description into workload lines. Please use the manual workload form below.",
        422,
      );
    }

    const parsed = parseIntakeResponse(rawText);
    if (!parsed.ok) {
      return jsonError(
        "We couldn't turn that description into a valid workload automatically. Please use the manual workload form below.",
        422,
      );
    }

    return Response.json(
      { ok: true as const, data: parsed.data },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return jsonError(
      "Something went wrong while parsing your description. Please use the manual workload form below.",
      500,
    );
  }
}
