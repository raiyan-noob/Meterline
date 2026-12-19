import "server-only";

import { Resend } from "resend";
import type { SavingsBand } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

const DEFAULT_EMAIL_FROM = "Meterline <onboarding@resend.dev>";

export interface SendReportEmailParams {
  to: string;
  reportId: string;
  annualSavings: number;
  monthlySavings: number;
  savingsBand: SavingsBand;
  wantsCall?: boolean;
  priceAlerts?: boolean;
}

export interface SendReportEmailResult {
  sent: boolean;
  reason?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildReportUrl(reportId: string): string {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"
  ).replace(/\/+$/, "");
  return `${base}/r/${encodeURIComponent(reportId)}`;
}

/**
 * Send a saved report link to a lead via Resend.
 * Never throws — callers should still treat a saved lead as successful if email fails.
 */
export async function sendReportLinkEmail(
  params: SendReportEmailParams,
): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "Email delivery is not configured." };
  }

  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
  const reportUrl = buildReportUrl(params.reportId);

  const isEfficient = params.savingsBand === "efficient";
  const subject = isEfficient
    ? "Your Meterline LLM Cost Report (already running lean)"
    : `Your Meterline LLM Cost Report — ${formatUsd(params.annualSavings)}/yr in savings`;

  const headline = isEfficient
    ? "Your LLM workload is already running lean (under $50/month in self-serve savings)."
    : `Your Meterline report found ${formatUsd(params.monthlySavings)}/month (${formatUsd(params.annualSavings)}/year) in self-serve LLM savings.`;

  const extras: string[] = [];
  if (params.wantsCall) {
    extras.push(
      "We've noted your request for a 15-minute Meterline committed-capacity call and will follow up shortly.",
    );
  }
  if (params.priceAlerts) {
    extras.push(
      "You're signed up for model price-drop alerts — we'll only email when a newer or cheaper model beats your current setup.",
    );
  }

  const text = [
    headline,
    "",
    `View or share your full breakdown: ${reportUrl}`,
    ...(extras.length > 0 ? ["", ...extras] : []),
    "",
    "— Meterline",
  ].join("\n");

  const extrasHtml = extras
    .map(
      (line) =>
        `<p style="margin:0 0 12px;color:#334155;font-size:14px;line-height:1.5;">${escapeHtml(line)}</p>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
      <p style="margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#059669;text-transform:uppercase;">Meterline</p>
      <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;">Your LLM Cost Report</h1>
      <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">${escapeHtml(headline)}</p>
      <p style="margin:0 0 24px;">
        <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">Open your report</a>
      </p>
      ${extrasHtml}
      <p style="margin:20px 0 0;color:#64748b;font-size:12px;line-height:1.5;">
        Direct link: <a href="${escapeHtml(reportUrl)}" style="color:#0f172a;">${escapeHtml(reportUrl)}</a>
      </p>
    </div>
  </body>
</html>`;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
      text,
    });

    if (error) {
      return { sent: false, reason: "Email provider rejected the message." };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "Email delivery temporarily failed." };
  }
}

export interface SendPriceAlertEmailParams {
  to: string;
  reportId: string;
  previousOptimisedMonthly: number;
  newOptimisedMonthly: number;
  newAnnualSavings: number;
  pricingVersion: string;
  recommendedModelChanged: boolean;
}

/**
 * Notify a subscribed lead when provider price updates materially change their
 * saved report's optimised cost or recommended models. Never throws.
 */
export async function sendPriceAlertEmail(
  params: SendPriceAlertEmailParams,
): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "Email delivery is not configured." };
  }

  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
  const reportUrl = buildReportUrl(params.reportId);
  const monthlyDiff = params.previousOptimisedMonthly - params.newOptimisedMonthly;
  const direction = monthlyDiff >= 0 ? "dropped" : "changed";

  const subject = `Meterline price update: your optimised LLM spend ${direction} to ${formatUsd(params.newOptimisedMonthly)}/mo`;

  const summary =
    monthlyDiff >= 0
      ? `Provider prices updated (${params.pricingVersion}): your optimised monthly spend dropped from ${formatUsd(params.previousOptimisedMonthly)}/mo to ${formatUsd(params.newOptimisedMonthly)}/mo (${formatUsd(params.newAnnualSavings)}/yr total savings).`
      : `Provider prices updated (${params.pricingVersion}): your optimised monthly spend moved from ${formatUsd(params.previousOptimisedMonthly)}/mo to ${formatUsd(params.newOptimisedMonthly)}/mo.`;

  const modelNote = params.recommendedModelChanged
    ? "A newer or cheaper model now ranks #1 for at least one line in your workload."
    : "";

  const text = [
    summary,
    ...(modelNote ? ["", modelNote] : []),
    "",
    `View your saved report: ${reportUrl}`,
    "",
    "— Meterline",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
      <p style="margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#059669;text-transform:uppercase;">Meterline · Price Alert</p>
      <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;">Your LLM cost estimate changed</h1>
      <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">${escapeHtml(summary)}</p>
      ${modelNote ? `<p style="margin:0 0 20px;color:#334155;font-size:14px;line-height:1.5;">${escapeHtml(modelNote)}</p>` : ""}
      <p style="margin:0 0 20px;">
        <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">Review updated breakdown</a>
      </p>
      <p style="margin:0;color:#64748b;font-size:12px;">You received this because you opted into Meterline model price-drop alerts.</p>
    </div>
  </body>
</html>`;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
      text,
    });
    if (error) {
      return { sent: false, reason: "Email provider rejected the alert." };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "Alert email delivery failed." };
  }
}
