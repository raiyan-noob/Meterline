import { timingSafeEqual } from "node:crypto";
import { evaluatePriceChange } from "@/lib/engine/priceAlerts";
import type { ReportResult } from "@/lib/engine/types";
import type { Workload } from "@/lib/intake/schema";
import { PRICING_VERSION } from "@/lib/pricing/catalog";
import { sendPriceAlertEmail } from "@/lib/server/email";
import { readBoundedJson } from "@/lib/server/request";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 4 * 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

interface AlertLeadRow {
  email: string;
  report_id: string | null;
}

interface AlertReportRow {
  id: string;
  workload: Workload;
  result: ReportResult;
  pricing_version: string;
}

function isAuthorized(request: Request, expectedSecret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;

  const provided = Buffer.from(header.slice(prefix.length).trim());
  const expected = Buffer.from(expectedSecret);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

export async function POST(request: Request): Promise<Response> {
  try {
    const secret = process.env.ALERTS_CRON_SECRET?.trim();
    if (!secret) {
      return Response.json(
        { ok: false, error: "Price-change alerts job is not configured." },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    if (!isAuthorized(request, secret)) {
      return Response.json(
        { ok: false, error: "Unauthorized." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    let dryRun = false;
    let forceCompare = false;
    const rawContentLength = request.headers.get("content-length");
    if (rawContentLength !== "0") {
      const parsedBody = await readBoundedJson(request, MAX_BODY_BYTES);
      if (parsedBody.ok && parsedBody.data && typeof parsedBody.data === "object") {
        const opts = parsedBody.data as {
          dryRun?: unknown;
          forceCompare?: unknown;
        };
        dryRun = opts.dryRun === true;
        forceCompare = opts.forceCompare === true;
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: leadRows, error: leadsError } = await supabase
      .from("leads")
      .select("email, report_id")
      .eq("price_alerts", true)
      .not("report_id", "is", null)
      .limit(500);

    if (leadsError) {
      return Response.json(
        { ok: false, error: "Could not load alert subscribers." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    const subscribers = (leadRows ?? []) as AlertLeadRow[];
    const reportIds = Array.from(
      new Set(
        subscribers
          .map((row) => row.report_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    if (reportIds.length === 0) {
      return Response.json(
        {
          ok: true,
          pricingVersion: PRICING_VERSION,
          dryRun,
          checked: 0,
          wouldNotify: 0,
          emailed: 0,
          skipped: 0,
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    const { data: reportRows, error: reportsError } = await supabase
      .from("reports")
      .select("id, workload, result, pricing_version")
      .in("id", reportIds);

    if (reportsError) {
      return Response.json(
        { ok: false, error: "Could not load saved reports." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    const reportById = new Map<string, AlertReportRow>(
      ((reportRows ?? []) as AlertReportRow[]).map((r) => [r.id, r]),
    );

    let checked = 0;
    let wouldNotify = 0;
    let emailed = 0;
    let skipped = 0;
    const seenPairs = new Set<string>();

    for (const sub of subscribers) {
      if (!sub.report_id) continue;
      const dedupeKey = `${sub.email.toLowerCase()}:${sub.report_id}`;
      if (seenPairs.has(dedupeKey)) continue;
      seenPairs.add(dedupeKey);

      const report = reportById.get(sub.report_id);
      if (!report) {
        skipped++;
        continue;
      }

      checked++;
      const evaluation = evaluatePriceChange(
        {
          workload: report.workload,
          result: report.result,
          pricingVersion: report.pricing_version,
        },
        { forceCompare },
      );

      if (!evaluation.shouldNotify) {
        skipped++;
        continue;
      }

      wouldNotify++;
      if (dryRun) continue;

      const sent = await sendPriceAlertEmail({
        to: sub.email,
        reportId: report.id,
        previousOptimisedMonthly: evaluation.previousOptimisedMonthly,
        newOptimisedMonthly: evaluation.newOptimisedMonthly,
        newAnnualSavings: evaluation.recomputed.annualSavings,
        pricingVersion: evaluation.currentPricingVersion,
        recommendedModelChanged: evaluation.recommendedModelChanged,
      });

      if (sent.sent) {
        emailed++;
      }
    }

    return Response.json(
      {
        ok: true,
        pricingVersion: PRICING_VERSION,
        dryRun,
        checked,
        wouldNotify,
        emailed,
        skipped,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return Response.json(
      { ok: false, error: "Unexpected error running price-change alerts." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
