import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetReportById = vi.fn();

vi.mock("@/lib/server/reports", () => ({
  getReportById: (...args: unknown[]) => mockGetReportById(...args),
}));

import ReportOpenGraphImage, {
  alt,
  contentType,
  size,
} from "@/app/r/[id]/opengraph-image";
import { generateMetadata } from "@/app/r/[id]/page";
import { calculate } from "@/lib/engine/calculate";
import type { Workload } from "@/lib/intake/schema";

const SAMPLE_WORKLOAD: Workload = {
  lines: [
    {
      label: "Support bot",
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

function makeSavedReport() {
  const result = calculate(SAMPLE_WORKLOAD);
  return {
    id: "Ab12Cd34Ef",
    createdAt: "2026-12-18T12:00:00.000Z",
    workload: SAMPLE_WORKLOAD,
    result,
    currentMonthly: result.currentMonthly,
    optimisedMonthly: result.optimisedMonthly,
    annualSavings: result.annualSavings,
    pricingVersion: result.pricingVersion,
    engineVersion: result.engineVersion,
  };
}

describe("report Open Graph metadata and image", () => {
  beforeEach(() => {
    mockGetReportById.mockReset();
  });

  it("generates Open Graph + twitter summary_large_image metadata without overriding colocated opengraph-image", async () => {
    const saved = makeSavedReport();
    mockGetReportById.mockResolvedValueOnce(saved);

    const meta = await generateMetadata({
      params: Promise.resolve({ id: saved.id }),
      searchParams: Promise.resolve({}),
    });

    expect(String(meta.title)).toContain("Save $");
    expect(String(meta.title)).toContain("/yr");
    expect(meta.openGraph).toBeDefined();
    expect(meta.openGraph?.url).toBe(`/r/${saved.id}`);
    expect("images" in (meta.openGraph ?? {})).toBe(false);
    expect(meta.twitter).toBeDefined();
    expect((meta.twitter as { card?: string })?.card).toBe(
      "summary_large_image",
    );
    expect("images" in (meta.twitter ?? {})).toBe(false);
  });

  it("returns noindex metadata when a report does not exist", async () => {
    mockGetReportById.mockResolvedValueOnce(null);

    const meta = await generateMetadata({
      params: Promise.resolve({ id: "Missing123" }),
      searchParams: Promise.resolve({}),
    });

    expect(String(meta.title)).toContain("not found");
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("exports standard 1200x630 PNG OG image config and returns a Response for valid and missing reports", async () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt.length).toBeGreaterThan(0);

    mockGetReportById.mockResolvedValueOnce(makeSavedReport());
    const validRes = await ReportOpenGraphImage({
      params: Promise.resolve({ id: "Ab12Cd34Ef" }),
    });
    expect(validRes).toBeInstanceOf(Response);

    mockGetReportById.mockResolvedValueOnce(null);
    const missingRes = await ReportOpenGraphImage({
      params: Promise.resolve({ id: "Missing123" }),
    });
    expect(missingRes).toBeInstanceOf(Response);
  });
});
