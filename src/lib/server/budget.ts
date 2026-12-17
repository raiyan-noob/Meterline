import "server-only";

import { getSupabaseAdmin } from "@/lib/server/supabase";

/** Default daily cap sits safely below the assignment's $5/day hard ceiling. */
export const DEFAULT_DAILY_CAP_USD = 4.5;

/** Hard ceiling that cannot be exceeded even if LLM_DAILY_CAP_USD is misconfigured. */
export const HARD_MAX_DAILY_CAP_USD = 5.0;

/**
 * Conservative upper-bound estimate per `/api/intake` call on `gemini-3.5-flash-lite`
 * ($0.30/1M in, $2.50/1M out): ~1,500 max input (~$0.00045) + 800 max output (~$0.0020)
 * ≈ $0.00245 worst-case, rounded up >2x to $0.005 for safety.
 */
export const ESTIMATED_INTAKE_CALL_COST_USD = 0.005;

export function resolveDailyCapUsd(raw: string | undefined): number {
  if (!raw) return DEFAULT_DAILY_CAP_USD;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_DAILY_CAP_USD;
  return Math.min(parsed, HARD_MAX_DAILY_CAP_USD);
}

export interface BudgetReservationResult {
  allowed: boolean;
  capUsd: number;
  reason?: string;
}

/**
 * Atomically reserve estimated spend against today's UTC daily LLM budget via
 * the `reserve_llm_budget` Postgres RPC. Fails closed on database errors.
 */
export async function reserveLlmBudget(
  estimatedCostUsd = ESTIMATED_INTAKE_CALL_COST_USD,
): Promise<BudgetReservationResult> {
  const capUsd = resolveDailyCapUsd(process.env.LLM_DAILY_CAP_USD);

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("reserve_llm_budget", {
      p_estimated_cost: estimatedCostUsd,
      p_cap: capUsd,
    });

    if (error || typeof data !== "boolean") {
      return {
        allowed: false,
        capUsd,
        reason: "Daily AI budget check is temporarily unavailable.",
      };
    }

    if (!data) {
      return {
        allowed: false,
        capUsd,
        reason:
          "Daily AI intake limit reached. You can still use the manual workload form below.",
      };
    }

    return { allowed: true, capUsd };
  } catch {
    return {
      allowed: false,
      capUsd,
      reason: "Daily AI budget check is temporarily unavailable.",
    };
  }
}
