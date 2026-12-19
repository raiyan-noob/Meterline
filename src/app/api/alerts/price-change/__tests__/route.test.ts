import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockLeadsResult = vi.fn();
const mockReportsResult = vi.fn();
const mockSendPriceAlertEmail = vi.fn();

vi.mock("@/lib/server/supabase", () => ({
  getSupabaseAdmin: () => ({
    from: (table: string) => {
      if (table === "leads") {
        return {
          select: () => ({
            eq: () => ({
              not: () => ({
                limit: () => mockLeadsResult(),
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          in: () => mockReportsResult(),
        }),
      };
    },
  }),
}));

vi.mock("@/lib/server/email", () => ({
  sendPriceAlertEmail: (...args: unknown[]) => mockSendPriceAlertEmail(...args),
}));

import { POST } from "@/app/api/alerts/price-change/route";
import { calculate } from "@/lib/engine/calculate";
import type { Workload } from "@/lib/intake/schema";

const ORIGINAL_ENV = { ...process.env };

const SAMPLE_WORKLOAD: Workload = {
  lines: [
    {
      label: "Support chat",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.5,
      batchableShare: 0,
    },
  ],
};

describe("POST /api/alerts/price-change", () => {
  beforeEach(() => {
    mockLeadsResult.mockReset();
    mockReportsResult.mockReset();
    mockSendPriceAlertEmail.mockReset();
    process.env = {
      ...ORIGINAL_ENV,
      ALERTS_CRON_SECRET: "super-secret-cron-token",
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("rejects missing or invalid Bearer token with 401", async () => {
    const res = await POST(
      new Request("http://localhost/api/alerts/price-change", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-token" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("supports dryRun mode without sending any emails", async () => {
    const current = calculate(SAMPLE_WORKLOAD);
    mockLeadsResult.mockResolvedValueOnce({
      data: [{ email: "eng@acme.com", report_id: "Ab12Cd34Ef" }],
      error: null,
    });
    mockReportsResult.mockResolvedValueOnce({
      data: [
        {
          id: "Ab12Cd34Ef",
          workload: SAMPLE_WORKLOAD,
          result: { ...current, optimisedMonthly: current.optimisedMonthly + 80 },
          pricing_version: "2026-11-01",
        },
      ],
      error: null,
    });

    const res = await POST(
      new Request("http://localhost/api/alerts/price-change", {
        method: "POST",
        headers: {
          Authorization: "Bearer super-secret-cron-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dryRun: true }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.checked).toBe(1);
    expect(json.wouldNotify).toBe(1);
    expect(json.emailed).toBe(0);
    expect(mockSendPriceAlertEmail).not.toHaveBeenCalled();
  });

  it("emails only subscribers whose saved report changed materially", async () => {
    const current = calculate(SAMPLE_WORKLOAD);
    mockLeadsResult.mockResolvedValueOnce({
      data: [
        { email: "changed@acme.com", report_id: "OldReport1" },
        { email: "unchanged@acme.com", report_id: "NewReport2" },
      ],
      error: null,
    });
    mockReportsResult.mockResolvedValueOnce({
      data: [
        {
          id: "OldReport1",
          workload: SAMPLE_WORKLOAD,
          result: { ...current, optimisedMonthly: current.optimisedMonthly + 150 },
          pricing_version: "2026-10-01",
        },
        {
          id: "NewReport2",
          workload: SAMPLE_WORKLOAD,
          result: current,
          pricing_version: current.pricingVersion,
        },
      ],
      error: null,
    });
    mockSendPriceAlertEmail.mockResolvedValueOnce({ sent: true });

    const res = await POST(
      new Request("http://localhost/api/alerts/price-change", {
        method: "POST",
        headers: {
          Authorization: "Bearer super-secret-cron-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dryRun: false }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.checked).toBe(2);
    expect(json.wouldNotify).toBe(1);
    expect(json.emailed).toBe(1);
    expect(json.skipped).toBe(1);
    expect(mockSendPriceAlertEmail).toHaveBeenCalledTimes(1);
    expect(mockSendPriceAlertEmail.mock.calls[0][0].to).toBe("changed@acme.com");
  });
});
