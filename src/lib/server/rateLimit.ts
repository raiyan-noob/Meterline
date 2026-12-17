import "server-only";

import { getClientIp } from "@/lib/server/ip";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export { getClientIp };

export interface RateLimitParams {
  route: string;
  ip: string;
  limit: number;
  windowSeconds?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  error?: string;
}

export function readPositiveIntEnv(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Atomically increment a fixed-window counter in Supabase (`hit_rate_limit` RPC).
 * Fails closed (`allowed: false`) on database errors so abuse limits are never silently bypassed.
 */
export async function checkRateLimit({
  route,
  ip,
  limit,
  windowSeconds = 3600,
}: RateLimitParams): Promise<RateLimitResult> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: `${route}:${ip}`,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error || typeof data !== "boolean") {
      return {
        allowed: false,
        error: "Rate limit check is temporarily unavailable.",
      };
    }

    return { allowed: data };
  } catch {
    return {
      allowed: false,
      error: "Rate limit check is temporarily unavailable.",
    };
  }
}
