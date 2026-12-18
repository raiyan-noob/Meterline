import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockMaybeSingle = vi.fn();
const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock("@/lib/server/supabase", () => ({
  getSupabaseAdmin: () => ({ from: mockFrom }),
}));

import { calculate } from "@/lib/engine/calculate";
import type { Workload } from "@/lib/intake/schema";
import { getReportById } from "@/lib/server/reports";

const SAMPLE_WORKLOAD: Workload = {
  lines: [
    {
      label: "Support chat",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0.4,
      batchableShare: 0,
    },
  ],
};

describe("getReportById", () => {
  beforeEach(() => {
    mockMaybeSingle.mockReset();
    mockEq.mockClear();
    mockSelect.mockClear();
    mockFrom.mockClear();
  });

  it("returns null for malformed IDs without querying Supabase", async () => {
    expect(await getReportById("")).toBeNull();
    expect(await getReportById("bad/id?x=1")).toBeNull();
    expect(await getReportById("short")).toBeNull();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("queries only the public reports table (never leads) and maps saved fields", async () => {
    const result = calculate(SAMPLE_WORKLOAD);
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        id: "Ab12Cd34Ef",
        created_at: "2026-12-18T10:00:00.000Z",
        workload: SAMPLE_WORKLOAD,
        result,
        current_monthly: "800.00",
        optimised_monthly: "120.50",
        annual_savings: "8154.00",
        pricing_version: result.pricingVersion,
        engine_version: result.engineVersion,
      },
      error: null,
    });

    const report = await getReportById("Ab12Cd34Ef");

    expect(mockFrom).toHaveBeenCalledWith("reports");
    expect(mockSelect).toHaveBeenCalledTimes(1);
    const selectArg = String(
      (mockSelect.mock.calls as unknown[][])[0]?.[0] ?? "",
    );
    expect(selectArg).not.toContain("leads");
    expect(selectArg).not.toContain("email");
    expect(mockEq).toHaveBeenCalledWith("id", "Ab12Cd34Ef");

    expect(report).not.toBeNull();
    expect(report?.id).toBe("Ab12Cd34Ef");
    expect(report?.currentMonthly).toBe(800);
    expect(report?.optimisedMonthly).toBe(120.5);
    expect(report?.annualSavings).toBe(8154);
    expect(report?.result).toEqual(result);
  });

  it("returns null when no matching report row exists", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const report = await getReportById("Missing123");
    expect(report).toBeNull();
  });
});
