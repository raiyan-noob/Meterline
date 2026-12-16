import type { WorkloadLine } from "@/lib/intake/schema";
import type { ModelPrice, Provider, QualityTier } from "@/lib/types";

/** Self-serve optimisation levers in the exact order applied by the cost engine. */
export const LEVER_NAMES = ["downgrade", "routing", "caching", "batch"] as const;
export type LeverName = (typeof LEVER_NAMES)[number];

/**
 * Headline savings bands driving Results page messaging:
 * - "efficient": monthly savings < $50 (honest "already efficient" + price-drop alert)
 * - "normal": $50 <= monthly savings <= $1,000
 * - "high": monthly savings > $1,000 (prominent Meterline CTA)
 */
export type SavingsBand = "efficient" | "normal" | "high";

/** Monthly USD breakdown for a single workload line. */
export interface LineCost {
  input: number;
  cachedInput: number;
  output: number;
  total: number;
}

/** Effect of a single optimisation lever applied sequentially to the running monthly cost. */
export interface LeverResult {
  lever: LeverName;
  applied: boolean;
  before: number;
  after: number;
  savings: number;
  note: string;
}

/** One candidate model shown in the per-line top-3 comparison table. */
export interface ModelOption {
  modelId: string;
  displayName: string;
  provider: Provider;
  tier: QualityTier;
  monthlyCost: number;
  monthlySavings: number;
  tradeoff: string;
  sourceUrl: string;
}

/** Additional savings from Meterline's flat 20% committed-capacity discount (shown separately). */
export interface CommittedCapacityResult {
  discountRate: number;
  monthlySavings: number;
  annualSavings: number;
  monthlyAfterDiscount: number;
  note: string;
}

/** Complete calculation result for one workload line. */
export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelPrice;
  finalModel: ModelPrice;
  /** Non-null when the routing lever splits easy traffic to the provider's small model. */
  routedSmallModel: ModelPrice | null;
  baselineCost: LineCost;
  optimisedCost: LineCost;
  levers: readonly LeverResult[];
  monthlySavings: number;
  annualSavings: number;
  committedCapacity: CommittedCapacityResult;
  topOptions: readonly ModelOption[];
  reason: string;
}

/** Total monthly USD saved by each self-serve lever across all workload lines. */
export type LeverTotals = Record<LeverName, number>;

/** Full deterministic cost report persisted in Supabase `reports.result` (JSON-serializable). */
export interface ReportResult {
  lines: readonly LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  leverTotals: LeverTotals;
  committedCapacity: CommittedCapacityResult;
  savingsBand: SavingsBand;
  pricingVersion: string;
  engineVersion: string;
}
