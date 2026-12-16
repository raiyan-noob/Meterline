import { describe, expect, it } from "vitest";
import {
  getModel,
  METERLINE_COMMITTED_DISCOUNT,
  MODEL_CATALOG,
  modelsByProvider,
  PRICING_VERSION,
  smallestModel,
} from "@/lib/pricing/catalog";
import { PROVIDERS } from "@/lib/types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

describe("price catalog", () => {
  it("covers all 6 providers with expected size tiers", () => {
    expect(PROVIDERS).toHaveLength(6);

    for (const provider of PROVIDERS) {
      const models = modelsByProvider(provider);
      const sizes = new Set(models.map((m) => m.size));

      expect(sizes.has("flagship")).toBe(true);
      expect(sizes.has("small")).toBe(true);

      // DeepSeek's first-party API exposes 2 active text models (flagship + small).
      if (provider === "deepseek") {
        expect(models).toHaveLength(2);
      } else {
        expect(sizes.has("mid")).toBe(true);
        expect(models).toHaveLength(3);
      }
    }
  });

  it("has unique model IDs and valid catalog-level constants", () => {
    const ids = MODEL_CATALOG.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.trim().length).toBeGreaterThan(0);
    }

    expect(PRICING_VERSION).toMatch(ISO_DATE_RE);
    expect(METERLINE_COMMITTED_DISCOUNT).toBe(0.2);
  });

  it("has strictly positive, internally consistent prices and discounts", () => {
    for (const m of MODEL_CATALOG) {
      expect(m.inputPerM).toBeGreaterThan(0);
      expect(m.outputPerM).toBeGreaterThan(0);

      if (m.cachedInputPerM !== null) {
        expect(m.cachedInputPerM).toBeGreaterThan(0);
        expect(m.cachedInputPerM).toBeLessThan(m.inputPerM);
      }

      if (m.cacheWritePerM !== null) {
        expect(m.cacheWritePerM).toBeGreaterThanOrEqual(m.inputPerM);
      }

      if (m.batchDiscount !== null) {
        expect(m.batchDiscount).toBeGreaterThan(0);
        expect(m.batchDiscount).toBeLessThan(1);
      }

      if (m.longContext) {
        expect(m.longContext.thresholdTokens).toBeGreaterThan(0);
        expect(m.longContext.inputPerM).toBeGreaterThan(m.inputPerM);
        expect(m.longContext.outputPerM).toBeGreaterThan(m.outputPerM);
      }
    }
  });

  it("cites an HTTPS source URL and check date for every model", () => {
    for (const m of MODEL_CATALOG) {
      expect(m.sourceUrl).toMatch(/^https:\/\//);
      expect(m.checkedAt).toMatch(ISO_DATE_RE);
      expect(m.displayName.trim().length).toBeGreaterThan(0);
    }
  });

  it("supports lookup helpers for every model and provider", () => {
    for (const m of MODEL_CATALOG) {
      expect(getModel(m.id)).toEqual(m);
    }
    expect(getModel("non-existent-model")).toBeUndefined();

    for (const provider of PROVIDERS) {
      const small = smallestModel(provider);
      expect(small.provider).toBe(provider);
      expect(small.size).toBe("small");
    }
  });
});
