"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CostPreview } from "@/components/workload/CostPreview";
import { CsvUsageImport } from "@/components/workload/CsvUsageImport";
import { PlainEnglishIntake } from "@/components/workload/PlainEnglishIntake";
import {
  WorkloadLineCard,
  type LineFieldErrors,
} from "@/components/workload/WorkloadLineCard";
import {
  MAX_WORKLOAD_LINES,
  useWorkload,
  type EditableWorkloadLine,
} from "@/hooks/useWorkload";
import { calculate } from "@/lib/engine/calculate";
import type { CsvImportSummary } from "@/lib/intake/csvImport";
import {
  WorkloadLineSchema,
  WorkloadSchema,
  type IntakeResponse,
  type WorkloadLine,
} from "@/lib/intake/schema";
import { mapIntakeLinesToWorkload } from "@/lib/intake/toWorkload";

function validateLine(line: EditableWorkloadLine): LineFieldErrors {
  const result = WorkloadLineSchema.safeParse(line);
  if (result.success) return {};

  const fieldErrors: LineFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof WorkloadLine | undefined;
    if (!key || fieldErrors[key]) continue;

    if (key === "label") {
      fieldErrors.label = "Enter a short name for this workload line.";
    } else if (
      key === "requestsPerMonth" ||
      key === "avgInputTokens" ||
      key === "avgOutputTokens"
    ) {
      fieldErrors[key] =
        issue.code === "invalid_type"
          ? "Enter a whole number."
          : issue.message;
    } else {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

interface ReviewState {
  pending: boolean;
  notes: string;
  extractedCount: number;
}

type CreateReportResponse = { id: string } | { error?: string };

export function WorkloadForm() {
  const router = useRouter();
  const { lines, addLine, removeLine, updateLine, replaceLines, reset } =
    useWorkload();
  const [reviewState, setReviewState] = useState<ReviewState | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [isNavigating, startNavigation] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const manualFormRef = useRef<HTMLDivElement | null>(null);

  const isGeneratingReport = submittingReport || isNavigating;

  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        setSubmittingReport(false);
      }
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const errorsByUid = new Map<string, LineFieldErrors>(
    lines.map((line) => [line.uid, validateLine(line)]),
  );

  const hasErrors = Array.from(errorsByUid.values()).some(
    (errs) => Object.keys(errs).length > 0,
  );

  const parsedWorkload = hasErrors ? null : WorkloadSchema.safeParse({ lines });
  const preview =
    !reviewState?.pending && parsedWorkload?.success
      ? calculate(parsedWorkload.data)
      : null;

  function scrollToManualForm() {
    manualFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleExtracted(result: IntakeResponse) {
    const mapped = mapIntakeLinesToWorkload(result.lines);
    if (mapped.length === 0) return;

    replaceLines(mapped);
    setSubmitError(null);
    setReviewState({
      pending: true,
      notes: result.notes.trim(),
      extractedCount: mapped.length,
    });
    scrollToManualForm();
  }

  function handleCsvImported(summary: CsvImportSummary) {
    if (summary.lines.length === 0) return;

    replaceLines(summary.lines);
    setSubmitError(null);
    const sourceLabel =
      summary.source === "openai"
        ? "OpenAI"
        : summary.source === "anthropic"
          ? "Anthropic"
          : "CSV";
    const noteParts = [
      `Imported ${summary.rowCount} rows from ${sourceLabel} CSV (${summary.daySpan}-day span).`,
      ...summary.warnings,
    ];
    setReviewState({
      pending: true,
      notes: noteParts.join(" "),
      extractedCount: summary.lines.length,
    });
    scrollToManualForm();
  }

  function handleConfirmReview() {
    if (hasErrors) return;
    setReviewState((prev) => (prev ? { ...prev, pending: false } : null));
  }

  function handleReset() {
    setReviewState(null);
    setSubmitError(null);
    reset();
  }

  function handleUpdateLine(uid: string, patch: Partial<WorkloadLine>) {
    if (submitError) setSubmitError(null);
    updateLine(uid, patch);
  }

  async function handleCreateReport() {
    if (isGeneratingReport || hasErrors || !parsedWorkload?.success) return;

    setSubmittingReport(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedWorkload.data),
      });

      let payload: CreateReportResponse | null = null;
      try {
        payload = (await response.json()) as CreateReportResponse;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !("id" in payload) || !payload.id) {
        const message =
          payload && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Could not save your report right now. Please try again.";
        setSubmitError(message);
        return;
      }

      const targetUrl = `/r/${encodeURIComponent(payload.id)}`;
      startNavigation(() => {
        router.push(targetUrl);
      });
    } catch {
      setSubmitError(
        "Network error while generating your report. Please try again.",
      );
    } finally {
      setSubmittingReport(false);
    }
  }

  const inferredCount = lines.reduce(
    (sum, line) => sum + (line.inferred?.length ?? 0),
    0,
  );

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <PlainEnglishIntake
        onExtracted={handleExtracted}
        onFocusManualForm={scrollToManualForm}
      />

      <CsvUsageImport onImported={handleCsvImported} />

      <div ref={manualFormRef} className="space-y-5 scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Your LLM workload</h2>
            <p className="text-sm text-base-content/70">
              Add or edit one line per pipeline (for example, a live support bot plus a nightly tagging job). Changes save automatically.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleReset}
          >
            Reset defaults
          </button>
        </div>

        {reviewState?.pending && (
          <div
            role="status"
            aria-live="polite"
            className="alert alert-info alert-soft text-sm"
          >
            <div className="space-y-1.5 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  Review extracted workload ({reviewState.extractedCount}{" "}
                  {reviewState.extractedCount === 1 ? "line" : "lines"})
                </p>
                {inferredCount > 0 && (
                  <span className="badge badge-soft badge-warning badge-sm">
                    {inferredCount}{" "}
                    {inferredCount === 1 ? "inferred field" : "inferred fields"}
                  </span>
                )}
              </div>
              <p className="text-base-content/80">
                Fields badged <span className="badge badge-soft badge-warning badge-xs">inferred</span>{" "}
                were estimated from your description. Check them below, adjust anything that looks off, then confirm to view your savings.
              </p>
              {reviewState.notes && (
                <p className="text-xs text-base-content/70">
                  Note: {reviewState.notes}
                </p>
              )}
            </div>
          </div>
        )}

        {hasErrors && (
          <div role="alert" className="alert alert-error alert-soft text-sm">
            <span>
              Please fix the highlighted fields before calculating your full report.
            </span>
          </div>
        )}

        <div className="space-y-4">
          {lines.map((line, index) => (
            <WorkloadLineCard
              key={line.uid}
              line={line}
              index={index}
              canRemove={lines.length > 1}
              errors={errorsByUid.get(line.uid) ?? {}}
              onChange={handleUpdateLine}
              onRemove={removeLine}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => addLine()}
            disabled={lines.length >= MAX_WORKLOAD_LINES}
          >
            + Add workload line
          </button>
          <span className="text-xs text-base-content/75">
            {lines.length} / {MAX_WORKLOAD_LINES} lines
          </span>
        </div>

        {reviewState?.pending ? (
          <section
            aria-label="Confirm extracted workload"
            className="card bg-base-100 border border-primary/40 shadow-sm"
          >
            <div className="card-body flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
              <div className="space-y-1">
                <h3 className="text-base font-semibold">
                  Do these extracted numbers look right?
                </h3>
                <p className="text-sm text-base-content/70">
                  Confirm once you&apos;ve reviewed the inferred fields above to reveal your cost breakdown.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary meterline-cta"
                onClick={handleConfirmReview}
                disabled={hasErrors}
              >
                Confirm workload &amp; preview savings
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-4">
            <CostPreview report={preview} />

            <section
              aria-label="Generate full report"
              className="card meterline-surface border border-primary/40 shadow-sm hover:border-primary/60 hover:shadow-md"
            >
              <div className="card-body gap-3 p-5">
                {submitError && (
                  <div
                    role="alert"
                    className="alert alert-error alert-soft text-sm"
                  >
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-semibold">
                      Ready for the full breakdown?
                    </h3>
                    <p className="text-xs text-base-content/70">
                      Generates a permanent, shareable report with per-line
                      top-3 model options and lever chart. Free, no login.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary meterline-cta shrink-0"
                    onClick={handleCreateReport}
                    disabled={hasErrors || isGeneratingReport || !parsedWorkload?.success}
                  >
                    {isGeneratingReport && (
                      <span className="loading loading-spinner loading-xs" />
                    )}
                    {isGeneratingReport
                      ? "Generating report..."
                      : "See my savings"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
