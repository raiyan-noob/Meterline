import { randomBytes } from "node:crypto";
import { calculate } from "@/lib/engine/calculate";
import { WorkloadSchema } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";
import {
  checkRateLimit,
  getClientIp,
  readPositiveIntEnv,
} from "@/lib/server/rateLimit";
import { readBoundedJson } from "@/lib/server/request";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const DEFAULT_REPORTS_RATE_LIMIT_PER_HOUR = 30;
const MAX_REPORTS_BODY_BYTES = 32 * 1024;
const BASE62_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const REPORT_ID_LENGTH = 10;
const MAX_NUMERIC_14_2 = 999_999_999_999.99;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const ValidatedWorkloadSchema = WorkloadSchema.superRefine((workload, ctx) => {
  workload.lines.forEach((line, index) => {
    if (!getModel(line.modelId)) {
      ctx.addIssue({
        code: "custom",
        path: ["lines", index, "modelId"],
        message: "Unknown catalog model ID.",
      });
    }
  });
});

function generateReportId(): string {
  // Rejection sampling avoids modulo bias across the 62-char alphabet (62 * 4 = 248).
  let id = "";
  while (id.length < REPORT_ID_LENGTH) {
    const bytes = randomBytes(16);
    for (const byte of bytes) {
      if (byte >= 248) continue;
      id += BASE62_ALPHABET[byte % 62];
      if (id.length === REPORT_ID_LENGTH) break;
    }
  }
  return id;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: NO_STORE_HEADERS });
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Parse bounded JSON body & validate workload with Zod
    const bodyResult = await readBoundedJson(request, MAX_REPORTS_BODY_BYTES);
    if (!bodyResult.ok) {
      return jsonError(bodyResult.error, bodyResult.status);
    }

    const parsed = ValidatedWorkloadSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonError(
        "Workload validation failed. Check your lines, token counts, and selected models.",
        400,
      );
    }

    // 2. Per-IP hourly rate limit
    const ip = getClientIp(request);
    const hourlyLimit = readPositiveIntEnv(
      process.env.REPORTS_RATE_LIMIT_PER_HOUR,
      DEFAULT_REPORTS_RATE_LIMIT_PER_HOUR,
    );
    const rateLimit = await checkRateLimit({
      route: "reports",
      ip,
      limit: hourlyLimit,
      windowSeconds: 3600,
    });
    if (!rateLimit.allowed) {
      if (rateLimit.error) {
        return jsonError(
          "Report saving is temporarily unavailable. Please try again shortly.",
          503,
        );
      }
      return jsonError(
        "Too many reports created from your network. Please wait a bit and try again.",
        429,
      );
    }

    // 3. Authoritative server-side recompute (never trust client totals)
    const workload = parsed.data;
    const result = calculate(workload);

    const currentMonthly = roundCents(result.currentMonthly);
    const optimisedMonthly = roundCents(result.optimisedMonthly);
    const annualSavings = roundCents(result.annualSavings);

    if (
      !Number.isFinite(currentMonthly) ||
      !Number.isFinite(optimisedMonthly) ||
      !Number.isFinite(annualSavings) ||
      Math.abs(currentMonthly) > MAX_NUMERIC_14_2 ||
      Math.abs(optimisedMonthly) > MAX_NUMERIC_14_2 ||
      Math.abs(annualSavings) > MAX_NUMERIC_14_2
    ) {
      return jsonError(
        "Workload totals exceed supported numeric limits.",
        400,
      );
    }

    // 4. Insert into Supabase `reports` with a short URL-safe ID (retry once on collision)
    const supabase = getSupabaseAdmin();
    for (let attempt = 0; attempt < 2; attempt++) {
      const id = generateReportId();
      const { error } = await supabase.from("reports").insert({
        id,
        workload,
        result,
        current_monthly: currentMonthly,
        optimised_monthly: optimisedMonthly,
        annual_savings: annualSavings,
        pricing_version: result.pricingVersion,
        engine_version: result.engineVersion,
      });

      if (!error) {
        return Response.json(
          { id },
          { status: 201, headers: NO_STORE_HEADERS },
        );
      }

      if (error.code === "23505" && attempt === 0) {
        continue;
      }

      return jsonError(
        "Could not save your report right now. Please try again.",
        500,
      );
    }

    return jsonError(
      "Could not save your report right now. Please try again.",
      500,
    );
  } catch {
    return jsonError(
      "Something went wrong while saving your report. Please try again.",
      500,
    );
  }
}
