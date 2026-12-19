"use client";

import { useState, type FormEvent } from "react";
import { MAX_INTAKE_DESCRIPTION_CHARS } from "@/lib/intake/prompt";
import type { IntakeResponse } from "@/lib/intake/schema";

interface PlainEnglishIntakeProps {
  onExtracted: (result: IntakeResponse) => void;
  onFocusManualForm?: () => void;
}

type IntakeApiResponse =
  | { ok: true; data: IntakeResponse }
  | { ok: false; reason: string };

export function PlainEnglishIntake({
  onExtracted,
  onFocusManualForm,
}: PlainEnglishIntakeProps) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const charCount = description.length;
  const trimmed = description.trim();
  const isOverLimit = charCount > MAX_INTAKE_DESCRIPTION_CHARS;
  const nearLimit = charCount >= MAX_INTAKE_DESCRIPTION_CHARS - 200;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || isOverLimit || loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      let payload: IntakeApiResponse | null = null;
      try {
        payload = (await response.json()) as IntakeApiResponse;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.ok) {
        const reason =
          payload && !payload.ok && typeof payload.reason === "string"
            ? payload.reason
            : "We couldn't parse that description right now. Please use the manual workload form below.";
        setError(reason);
        return;
      }

      if (payload.data.lines.length === 0) {
        const note = payload.data.notes.trim();
        setError(
          note
            ? `${note} You can enter your workload directly in the manual form below.`
            : "No LLM workloads were found in that description. You can fill in the manual form below.",
        );
        return;
      }

      onExtracted(payload.data);
    } catch {
      setError(
        "Couldn't reach the intake service. Please fill in the manual workload form below.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Plain-English workload intake"
      className="card meterline-surface border border-base-300/80 shadow-sm hover:border-primary/35"
    >
      <form onSubmit={handleSubmit} className="card-body gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Describe your usage in plain English</h2>
            <p className="text-sm text-base-content/70">
              Optional shortcut: paste a rough summary and we&apos;ll pre-fill the form for you to review.
            </p>
          </div>
          <span className="badge badge-primary badge-sm font-medium">
            AI-assisted · review before calculating
          </span>
        </div>

        <fieldset className="fieldset">
          <div className="flex items-center justify-between">
            <label htmlFor="intake-description" className="fieldset-legend text-sm py-0">
              Your LLM workloads
            </label>
            <span
              id="intake-char-count"
              className={`font-mono text-xs ${
                isOverLimit
                  ? "text-error font-semibold"
                  : nearLimit
                    ? "text-warning"
                    : "text-base-content/75"
              }`}
            >
              {charCount.toLocaleString()} /{" "}
              {MAX_INTAKE_DESCRIPTION_CHARS.toLocaleString()}
            </span>
          </div>
          <textarea
            id="intake-description"
            rows={3}
            maxLength={MAX_INTAKE_DESCRIPTION_CHARS}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
            disabled={loading}
            aria-describedby="intake-char-count"
            placeholder="e.g. 50k support chats/month on Claude Sonnet 5.5 with a long system prompt, plus 200k nightly ticket classifications on GPT-6.3 Astra."
            className={`textarea w-full mt-1 leading-relaxed ${
              isOverLimit ? "textarea-error" : ""
            }`}
          />
        </fieldset>

        {error && (
          <div role="alert" className="alert alert-warning alert-soft text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span>{error}</span>
              {onFocusManualForm && (
                <button
                  type="button"
                  className="btn btn-xs btn-ghost underline"
                  onClick={onFocusManualForm}
                >
                  Jump to manual form
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-base-content/75">
            No costs are calculated by AI — deterministic pricing runs only after you review the fields below.
          </p>
          <button
            type="submit"
            className="btn btn-primary btn-sm meterline-cta"
            disabled={loading || !trimmed || isOverLimit}
          >
            {loading && <span className="loading loading-spinner loading-xs" />}
            {loading ? "Extracting workload..." : "Parse into form"}
          </button>
        </div>
      </form>
    </section>
  );
}
