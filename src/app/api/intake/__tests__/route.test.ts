import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockCheckRateLimit = vi.fn();
const mockReserveLlmBudget = vi.fn();

vi.mock("@/lib/server/rateLimit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/server/rateLimit")>(
    "@/lib/server/rateLimit",
  );
  return {
    ...actual,
    checkRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
  };
});

vi.mock("@/lib/server/budget", () => ({
  reserveLlmBudget: (...args: unknown[]) => mockReserveLlmBudget(...args),
}));

import { POST } from "@/app/api/intake/route";

const ORIGINAL_ENV = { ...process.env };

function makeRequest(body: unknown, headers?: Record<string, string>): Request {
  return new Request("http://localhost:3000/api/intake", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "203.0.113.42",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/intake", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockCheckRateLimit.mockReset();
    mockReserveLlmBudget.mockReset();
    process.env = {
      ...ORIGINAL_ENV,
      AI_INTAKE_ENABLED: "true",
      INTAKE_LLM_API_KEY: "test-secret-key",
      INTAKE_LLM_MODEL: "gemini-3.5-flash-lite",
      INTAKE_RATE_LIMIT_PER_HOUR: "5",
      INTAKE_MAX_CHARS: "2000",
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("blocks immediately when AI_INTAKE_ENABLED=false without calling rate limit, budget, or fetch", async () => {
    process.env.AI_INTAKE_ENABLED = "false";
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(makeRequest({ description: "50k support chats on GPT-6.3" }));
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.ok).toBe(false);
    expect(typeof json.reason).toBe("string");
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockReserveLlmBudget).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects empty or > 2000 character descriptions before touching rate limit or budget", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const emptyRes = await POST(makeRequest({ description: "   " }));
    expect(emptyRes.status).toBe(400);
    expect((await emptyRes.json()).ok).toBe(false);

    const longRes = await POST(makeRequest({ description: "a".repeat(2001) }));
    const longJson = await longRes.json();
    expect(longRes.status).toBe(400);
    expect(longJson.ok).toBe(false);
    expect(longJson.reason).toContain("2000");

    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockReserveLlmBudget).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("enforces rate limit (429) before reserving daily LLM budget", async () => {
    mockCheckRateLimit.mockResolvedValue({ allowed: false });
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(makeRequest({ description: "100k tickets/mo on Claude Sonnet" }));
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.ok).toBe(false);
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      route: "intake",
      ip: "203.0.113.42",
      limit: 5,
      windowSeconds: 3600,
    });
    expect(mockReserveLlmBudget).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("enforces daily budget cap (503) before calling the LLM", async () => {
    mockCheckRateLimit.mockResolvedValue({ allowed: true });
    mockReserveLlmBudget.mockResolvedValue({
      allowed: false,
      capUsd: 4.5,
      reason: "Daily AI intake limit reached.",
    });
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(makeRequest({ description: "100k tickets/mo on Claude Sonnet" }));
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json).toEqual({ ok: false, reason: "Daily AI intake limit reached." });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns safe 504 on AbortError timeout and 422 on invalid LLM schema output", async () => {
    mockCheckRateLimit.mockResolvedValue({ allowed: true });
    mockReserveLlmBudget.mockResolvedValue({ allowed: true, capUsd: 4.5 });

    const abortErr = new Error("The operation was aborted");
    abortErr.name = "AbortError";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(abortErr);

    const timeoutRes = await POST(makeRequest({ description: "50k support chats" }));
    const timeoutJson = await timeoutRes.json();
    expect(timeoutRes.status).toBe(504);
    expect(timeoutJson.ok).toBe(false);
    expect(timeoutJson.reason).toContain("timed out");
    expect(timeoutJson.reason).not.toContain("test-secret-key");

    // Invalid schema output (hallucinated modelId)
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      lines: [
                        {
                          label: "Bot",
                          modelId: "non-existent-model",
                          requestsPerMonth: 1000,
                          avgInputTokens: 500,
                          avgOutputTokens: 200,
                          taskType: "chat",
                          qualityRequirement: "good_enough",
                          cachedPrefixShare: 0,
                          batchableShare: 0,
                          inferred: [],
                        },
                      ],
                      notes: "",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const badRes = await POST(makeRequest({ description: "50k support chats" }));
    const badJson = await badRes.json();
    expect(badRes.status).toBe(422);
    expect(badJson.ok).toBe(false);
    expect(badJson.reason).toContain("manual workload form");
  });

  it("returns validated workload lines on a valid Gemini JSON response", async () => {
    mockCheckRateLimit.mockResolvedValue({ allowed: true });
    mockReserveLlmBudget.mockResolvedValue({ allowed: true, capUsd: 4.5 });

    const expectedPayload = {
      lines: [
        {
          label: "Customer support bot",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 50000,
          avgInputTokens: 800,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0.6,
          batchableShare: 0,
          inferred: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
      notes: "Mapped GPT-4-class support bot to gpt-6.3-astra.",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(expectedPayload) }],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const res = await POST(
      makeRequest({ description: "50k/mo GPT-4-class support bot with a long system prompt" }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(json).toEqual({ ok: true, data: expectedPayload });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain("gemini-3.5-flash-lite:generateContent");
    expect(String(url)).not.toContain("test-secret-key");
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe(
      "test-secret-key",
    );
    const sentBody = JSON.parse(String(init?.body));
    expect(sentBody.generationConfig.responseMimeType).toBe("application/json");
    expect(sentBody.generationConfig.responseSchema).toBeDefined();
    expect(sentBody.generationConfig.thinkingConfig).toEqual({
      thinkingLevel: "MINIMAL",
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });
});
