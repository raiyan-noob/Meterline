import { LeadInputSchema } from "@/lib/leads/schema";
import { sendReportLinkEmail } from "@/lib/server/email";
import {
  checkRateLimit,
  getClientIp,
  readPositiveIntEnv,
} from "@/lib/server/rateLimit";
import { getReportById, type SavedReport } from "@/lib/server/reports";
import { readBoundedJson } from "@/lib/server/request";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const DEFAULT_LEADS_RATE_LIMIT_PER_HOUR = 10;
const MAX_LEADS_BODY_BYTES = 4 * 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function jsonError(error: string, status: number): Response {
  return Response.json(
    { ok: false as const, error },
    { status, headers: NO_STORE_HEADERS },
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Parse bounded JSON body
    const bodyResult = await readBoundedJson(request, MAX_LEADS_BODY_BYTES);
    if (!bodyResult.ok) {
      return jsonError(bodyResult.error, bodyResult.status);
    }

    // 2. Validate lead fields with Zod
    const parsed = LeadInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const message =
        firstIssue?.path[0] === "email"
          ? firstIssue.message
          : "Please check the fields you entered and try again.";
      return jsonError(message, 400);
    }

    const lead = parsed.data;

    // 3. Honeypot: silently accept bot submissions without writing to DB
    if (lead.website.trim().length > 0) {
      return Response.json(
        { ok: true as const },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    // 4. Per-IP hourly rate limit
    const ip = getClientIp(request);
    const hourlyLimit = readPositiveIntEnv(
      process.env.LEADS_RATE_LIMIT_PER_HOUR,
      DEFAULT_LEADS_RATE_LIMIT_PER_HOUR,
    );
    const rateLimit = await checkRateLimit({
      route: "leads",
      ip,
      limit: hourlyLimit,
      windowSeconds: 3600,
    });
    if (!rateLimit.allowed) {
      if (rateLimit.error) {
        return jsonError(
          "Saving is temporarily unavailable. Please try again shortly.",
          503,
        );
      }
      return jsonError(
        "Too many submissions from your network. Please wait an hour and try again.",
        429,
      );
    }

    // 5. Verify reportId exists (if provided) to satisfy FK safely
    let linkedReport: SavedReport | null = null;
    if (lead.reportId) {
      try {
        linkedReport = await getReportById(lead.reportId);
      } catch {
        linkedReport = null;
      }
    }

    // 6. Insert into private `leads` table (never joined into public `/r/[id]`)
    const normalizedEmail = lead.email.toLowerCase();
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("leads").insert({
      report_id: linkedReport?.id ?? null,
      email: normalizedEmail,
      company: lead.company,
      role: lead.role,
      spend_band: lead.spendBand,
      wants_call: lead.wantsCall,
      price_alerts: lead.priceAlerts,
    });

    if (error) {
      return jsonError(
        "Could not save your request right now. Please try again.",
        500,
      );
    }

    // 7. Best-effort email with the report link — failure never loses the saved lead
    let emailSent = false;
    if (linkedReport) {
      const emailResult = await sendReportLinkEmail({
        to: normalizedEmail,
        reportId: linkedReport.id,
        annualSavings: linkedReport.annualSavings,
        monthlySavings: linkedReport.result.monthlySavings,
        savingsBand: linkedReport.result.savingsBand,
        wantsCall: lead.wantsCall,
        priceAlerts: lead.priceAlerts,
      });
      emailSent = emailResult.sent;
    }

    return Response.json(
      { ok: true as const, emailSent },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch {
    return jsonError(
      "Something went wrong while saving your request. Please try again.",
      500,
    );
  }
}
