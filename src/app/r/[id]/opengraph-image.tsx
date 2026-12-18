import { ImageResponse } from "next/og";
import { LEVER_NAMES, type LeverName } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";
import { getReportById } from "@/lib/server/reports";

export const alt = "Meterline LLM Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch / Off-Peak",
};

export default async function ReportOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReportById(id);

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0f172a",
            color: "#f8fafc",
            padding: "56px 64px",
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 24,
              fontWeight: 700,
              color: "#34d399",
              letterSpacing: "0.08em",
            }}
          >
            METERLINE
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
              Free LLM Cost Optimizer
            </div>
            <div style={{ fontSize: 28, color: "#cbd5e1" }}>
              Sourced model, caching, batch, and routing savings across 6 providers.
            </div>
          </div>
          <div style={{ fontSize: 20, color: "#94a3b8", display: "flex" }}>
            No login required · Official provider list prices
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const { result } = report;
  const pct = Math.round(result.savingsPercent);
  const lineCount = result.lines.length;
  const isEfficient = result.savingsBand === "efficient";

  const topLeverEntry = LEVER_NAMES.map((lever) => ({
    label: LEVER_LABELS[lever],
    savings: result.leverTotals[lever],
  })).sort((a, b) => b.savings - a.savings)[0];

  const topLeverText =
    topLeverEntry && topLeverEntry.savings >= 0.01
      ? `${topLeverEntry.label} (${formatUsd(topLeverEntry.savings)}/mo)`
      : "Already optimal";

  const headline = isEfficient
    ? "Already running lean"
    : `Save ${formatUsd(result.annualSavings)} / year`;

  const subtitle = isEfficient
    ? `Under $50/mo in self-serve savings across ${lineCount} ${lineCount === 1 ? "pipeline" : "pipelines"}`
    : `${formatUsd(result.monthlySavings)}/month saved (${pct}% lower) across ${lineCount} ${lineCount === 1 ? "pipeline" : "pipelines"}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "52px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                backgroundColor: "#10b981",
                color: "#022c22",
                fontSize: 20,
                fontWeight: 800,
                padding: "8px 16px",
                borderRadius: 999,
                letterSpacing: "0.06em",
              }}
            >
              METERLINE
            </div>
            <div style={{ fontSize: 22, color: "#94a3b8", display: "flex" }}>
              LLM Cost Report
            </div>
          </div>
          <div
            style={{
              fontSize: 20,
              color: "#64748b",
              display: "flex",
            }}
          >
            #{report.id}
          </div>
        </div>

        {/* Hero savings figure */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              fontSize: 78,
              fontWeight: 800,
              lineHeight: 1.05,
              color: isEfficient ? "#f8fafc" : "#34d399",
              display: "flex",
            }}
          >
            {headline}
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", display: "flex" }}>
            {subtitle}
          </div>
        </div>

        {/* Bottom metric strip */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", gap: 20 }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                backgroundColor: "#1e293b",
                borderRadius: 16,
                padding: "20px 24px",
                border: "1px solid #334155",
              }}
            >
              <div style={{ fontSize: 16, color: "#94a3b8", display: "flex" }}>
                CURRENT MONTHLY
              </div>
              <div style={{ fontSize: 34, fontWeight: 700, display: "flex" }}>
                {formatUsd(result.currentMonthly)}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                backgroundColor: "#1e293b",
                borderRadius: 16,
                padding: "20px 24px",
                border: "1px solid #334155",
              }}
            >
              <div style={{ fontSize: 16, color: "#94a3b8", display: "flex" }}>
                OPTIMISED MONTHLY
              </div>
              <div style={{ fontSize: 34, fontWeight: 700, display: "flex" }}>
                {formatUsd(result.optimisedMonthly)}
              </div>
            </div>

            <div
              style={{
                flex: 1.3,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                backgroundColor: "#1e293b",
                borderRadius: 16,
                padding: "20px 24px",
                border: "1px solid #334155",
              }}
            >
              <div style={{ fontSize: 16, color: "#94a3b8", display: "flex" }}>
                BIGGEST LEVER
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#e2e8f0",
                  display: "flex",
                }}
              >
                {topLeverText}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 18,
              color: "#94a3b8",
            }}
          >
            <div style={{ display: "flex" }}>
              Official list prices checked {report.pricingVersion}
            </div>
            <div style={{ display: "flex" }}>
              Deterministic math · Free · No login
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
