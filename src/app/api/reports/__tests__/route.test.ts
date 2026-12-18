import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockCheckRateLimit = vi.fn();
const mockInsert = vi.fn();
const mockFrom = vi.fn(() => ({ insert: mockInsert }));

vi.mock("@/lib/server/rateLimit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/server/rateLimit")>(
    "@/lib/server/rateLimit",
  );
  return {
    ...actual,
    checkRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
  };
});

vi.mock("@/lib/server/supabase", () => ({
  getSupabaseAdmin: () => ({ from: mockFrom }),
}));

import { POST } from "@/app/api/reports/route";
import { calculate, ENGINE_VERSION } from "@/lib/engine/calculate";
import type { Workload } from "@/lib/intake/schema";
import { PRICING_VERSION } from "@/lib/pricing/catalog";

const SAMPLE_WORKLOAD: Workload = {
  lines: [
    {
      label: "Support bot",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.5,
      batchableShare: 0,
    },
  ],
};

function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "198.51.100.25",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/reports", () => {
  beforeEach(() => {
    mockCheckRateLimit.mockReset();
    mockInsert.mockReset();
    mockFrom.mockClear();
  });

  it("rejects invalid JSON, empty lines, and unknown model IDs before rate limiting or DB writes", async () => {
    const badJson = await POST(makeRequest("{not json"));
    expect(badJson.status).toBe(400);

    const emptyLines = await POST(makeRequest({ lines: [] }));
    expect(emptyLines.status).toBe(400);

    const unknownModel = await POST(
      makeRequest({
        lines: [{ ...SAMPLE_WORKLOAD.lines[0], modelId: "made-up-model" }],
      }),
    );
    expect(unknownModel.status).toBe(400);

    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("enforces rate limit (429 / 503) before inserting into Supabase", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: false });
    const limitedRes = await POST(makeRequest(SAMPLE_WORKLOAD));
    expect(limitedRes.status).toBe(429);
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      route: "reports",
      ip: "198.51.100.25",
      limit: 30,
      windowSeconds: 3600,
    });

    mockCheckRateLimit.mockResolvedValueOnce({
      allowed: false,
      error: "DB unavailable",
    });
    const unavailableRes = await POST(makeRequest(SAMPLE_WORKLOAD));
    expect(unavailableRes.status).toBe(503);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("recomputes authoritative engine output server-side, ignores tampered fields, and returns a short base62 id", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true });
    mockInsert.mockResolvedValueOnce({ error: null });

    const expected = calculate(SAMPLE_WORKLOAD);

    // Send tampered totals alongside a valid workload — server must ignore them.
    const res = await POST(
      makeRequest({
        ...SAMPLE_WORKLOAD,
        currentMonthly: 1,
        annualSavings: 999_999_999,
        result: { fake: true },
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(json.id).toMatch(/^[0-9A-Za-z]{10}$/);

    expect(mockFrom).toHaveBeenCalledWith("reports");
    expect(mockInsert).toHaveBeenCalledTimes(1);

    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.id).toBe(json.id);
    expect(inserted.workload).toEqual(SAMPLE_WORKLOAD);
    expect(inserted.result).toEqual(expected);
    expect(inserted.current_monthly).toBe(
      Math.round(expected.currentMonthly * 100) / 100,
    );
    expect(inserted.optimised_monthly).toBe(
      Math.round(expected.optimisedMonthly * 100) / 100,
    );
    expect(inserted.annual_savings).toBe(
      Math.round(expected.annualSavings * 100) / 100,
    );
    expect(inserted.pricing_version).toBe(PRICING_VERSION);
    expect(inserted.engine_version).toBe(ENGINE_VERSION);
  });

  it("returns a safe 500 error without leaking database internals when insert fails", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true });
    mockInsert.mockResolvedValueOnce({
      error: { code: "42501", message: "permission denied for relation reports" },
    });

    const res = await POST(makeRequest(SAMPLE_WORKLOAD));
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(typeof json.error).toBe("string");
    expect(json.error).not.toContain("permission denied");
    expect(json.error).not.toContain("42501");
  });
});
