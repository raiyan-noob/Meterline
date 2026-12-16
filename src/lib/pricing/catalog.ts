import type { ModelPrice } from "@/lib/types";

/** Bump whenever any price changes; stored with every saved report. */
export const PRICING_VERSION = "TODO-YYYY-MM-DD";

/**
 * Day 1: fill from official pricing pages only. Every entry must also be listed
 * in PRICING_SOURCES.md with the same URL and check date.
 * Requirement: 6 providers × flagship / mid / small.
 */
export const MODEL_CATALOG: readonly ModelPrice[] = [];
