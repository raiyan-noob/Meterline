"use client";

import { CostPreview } from "@/components/workload/CostPreview";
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
import {
  WorkloadLineSchema,
  WorkloadSchema,
  type WorkloadLine,
} from "@/lib/intake/schema";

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

export function WorkloadForm() {
  const { lines, addLine, removeLine, updateLine, reset } = useWorkload();

  const errorsByUid = new Map<string, LineFieldErrors>(
    lines.map((line) => [line.uid, validateLine(line)]),
  );

  const hasErrors = Array.from(errorsByUid.values()).some(
    (errs) => Object.keys(errs).length > 0,
  );

  const parsedWorkload = hasErrors ? null : WorkloadSchema.safeParse({ lines });
  const preview = parsedWorkload?.success ? calculate(parsedWorkload.data) : null;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Your LLM workload</h2>
          <p className="text-sm text-base-content/70">
            Add one line per pipeline (for example, a live support bot plus a nightly tagging job). Changes save automatically.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={reset}
        >
          Reset defaults
        </button>
      </div>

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
            onChange={updateLine}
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
        <span className="text-xs text-base-content/60">
          {lines.length} / {MAX_WORKLOAD_LINES} lines
        </span>
      </div>

      <CostPreview report={preview} />
    </div>
  );
}
