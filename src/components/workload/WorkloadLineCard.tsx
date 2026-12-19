"use client";

import type { EditableWorkloadLine } from "@/hooks/useWorkload";
import type { WorkloadLine } from "@/lib/intake/schema";
import { getModel, modelsByProvider } from "@/lib/pricing/catalog";
import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type Provider,
  type QualityRequirement,
  type TaskType,
} from "@/lib/types";

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI (Open-Weight)",
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Conversational",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  code: "Code Generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export type LineFieldErrors = Partial<Record<keyof WorkloadLine, string>>;

interface WorkloadLineCardProps {
  line: EditableWorkloadLine;
  index: number;
  canRemove: boolean;
  errors: LineFieldErrors;
  onChange: (uid: string, patch: Partial<WorkloadLine>) => void;
  onRemove: (uid: string) => void;
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="badge badge-soft badge-warning badge-xs ml-1.5 font-normal">
      inferred
    </span>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-error text-xs mt-1">
      {message}
    </p>
  );
}

function parseIntField(raw: string): number {
  if (raw.trim() === "") return Number.NaN;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function WorkloadLineCard({
  line,
  index,
  canRemove,
  errors,
  onChange,
  onRemove,
}: WorkloadLineCardProps) {
  const currentModel = getModel(line.modelId);
  const currentProvider: Provider = currentModel?.provider ?? "openai";
  const providerModels = modelsByProvider(currentProvider);
  const inferred = new Set(line.inferred ?? []);

  const id = (field: string) => `${line.uid}-${field}`;

  function handleProviderChange(nextProvider: Provider) {
    const models = modelsByProvider(nextProvider);
    const nextModel = models[0];
    if (nextModel) {
      onChange(line.uid, { modelId: nextModel.id });
    }
  }

  const cachedPct = Math.round(line.cachedPrefixShare * 100);
  const batchPct = Math.round(line.batchableShare * 100);

  return (
    <section
      aria-label={`Workload line ${index + 1}`}
      className="card meterline-surface border border-base-300/80 shadow-sm hover:border-primary/30 min-w-0"
    >
      <div className="card-body gap-4 p-4 sm:p-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 pb-3">
          <div className="flex items-center gap-2">
            <span className="badge badge-neutral badge-sm font-mono">
              #{index + 1}
            </span>
            <h3 className="text-base font-semibold">
              {line.label.trim() || `Workload ${index + 1}`}
            </h3>
          </div>
          {canRemove && (
            <button
              type="button"
              className="btn btn-ghost btn-xs text-error"
              onClick={() => onRemove(line.uid)}
              aria-label={`Remove workload line ${index + 1}`}
            >
              Remove
            </button>
          )}
        </div>

        {/* Row 1: Label, Provider, Model */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <fieldset className="fieldset min-w-0">
            <label htmlFor={id("label")} className="fieldset-legend text-sm">
              Workload name
              <InferredBadge show={inferred.has("label")} />
            </label>
            <input
              id={id("label")}
              type="text"
              maxLength={80}
              placeholder="e.g. Support bot"
              value={line.label}
              onChange={(e) => onChange(line.uid, { label: e.target.value })}
              aria-invalid={Boolean(errors.label)}
              aria-describedby={errors.label ? id("label-err") : undefined}
              className={`input w-full ${errors.label ? "input-error" : ""}`}
            />
            <FieldError id={id("label-err")} message={errors.label} />
          </fieldset>

          <fieldset className="fieldset min-w-0">
            <label htmlFor={id("provider")} className="fieldset-legend text-sm">
              Current provider
            </label>
            <select
              id={id("provider")}
              value={currentProvider}
              onChange={(e) => handleProviderChange(e.target.value as Provider)}
              className="select w-full min-w-0"
            >
              {PROVIDERS.map((provider) => (
                <option key={provider} value={provider}>
                  {PROVIDER_LABELS[provider]}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset min-w-0">
            <label htmlFor={id("modelId")} className="fieldset-legend text-sm">
              Current model
              <InferredBadge show={inferred.has("modelId")} />
            </label>
            <select
              id={id("modelId")}
              value={line.modelId}
              onChange={(e) => onChange(line.uid, { modelId: e.target.value })}
              aria-invalid={Boolean(errors.modelId)}
              aria-describedby={errors.modelId ? id("modelId-err") : undefined}
              className={`select w-full min-w-0 ${errors.modelId ? "select-error" : ""}`}
            >
              {providerModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.displayName} (${model.inputPerM} / ${model.outputPerM} per 1M)
                </option>
              ))}
            </select>
            <FieldError id={id("modelId-err")} message={errors.modelId} />
          </fieldset>
        </div>

        {/* Row 2: Volume & token counts */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <fieldset className="fieldset">
            <label
              htmlFor={id("requestsPerMonth")}
              className="fieldset-legend text-sm"
            >
              Requests / month
              <InferredBadge show={inferred.has("requestsPerMonth")} />
            </label>
            <input
              id={id("requestsPerMonth")}
              type="number"
              inputMode="numeric"
              min={0}
              max={1_000_000_000}
              step={1000}
              value={
                Number.isNaN(line.requestsPerMonth) ? "" : line.requestsPerMonth
              }
              onChange={(e) =>
                onChange(line.uid, {
                  requestsPerMonth: parseIntField(e.target.value),
                })
              }
              aria-invalid={Boolean(errors.requestsPerMonth)}
              aria-describedby={
                errors.requestsPerMonth ? id("requestsPerMonth-err") : undefined
              }
              className={`input w-full ${errors.requestsPerMonth ? "input-error" : ""}`}
            />
            <FieldError
              id={id("requestsPerMonth-err")}
              message={errors.requestsPerMonth}
            />
          </fieldset>

          <fieldset className="fieldset">
            <label
              htmlFor={id("avgInputTokens")}
              className="fieldset-legend text-sm"
            >
              Avg input tokens / request
              <InferredBadge show={inferred.has("avgInputTokens")} />
            </label>
            <input
              id={id("avgInputTokens")}
              type="number"
              inputMode="numeric"
              min={0}
              max={2_000_000}
              step={100}
              value={
                Number.isNaN(line.avgInputTokens) ? "" : line.avgInputTokens
              }
              onChange={(e) =>
                onChange(line.uid, {
                  avgInputTokens: parseIntField(e.target.value),
                })
              }
              aria-invalid={Boolean(errors.avgInputTokens)}
              aria-describedby={
                errors.avgInputTokens ? id("avgInputTokens-err") : undefined
              }
              className={`input w-full ${errors.avgInputTokens ? "input-error" : ""}`}
            />
            <FieldError
              id={id("avgInputTokens-err")}
              message={errors.avgInputTokens}
            />
          </fieldset>

          <fieldset className="fieldset">
            <label
              htmlFor={id("avgOutputTokens")}
              className="fieldset-legend text-sm"
            >
              Avg output tokens / request
              <InferredBadge show={inferred.has("avgOutputTokens")} />
            </label>
            <input
              id={id("avgOutputTokens")}
              type="number"
              inputMode="numeric"
              min={0}
              max={200_000}
              step={50}
              value={
                Number.isNaN(line.avgOutputTokens) ? "" : line.avgOutputTokens
              }
              onChange={(e) =>
                onChange(line.uid, {
                  avgOutputTokens: parseIntField(e.target.value),
                })
              }
              aria-invalid={Boolean(errors.avgOutputTokens)}
              aria-describedby={
                errors.avgOutputTokens ? id("avgOutputTokens-err") : undefined
              }
              className={`input w-full ${errors.avgOutputTokens ? "input-error" : ""}`}
            />
            <FieldError
              id={id("avgOutputTokens-err")}
              message={errors.avgOutputTokens}
            />
          </fieldset>
        </div>

        {/* Row 3: Task type & quality requirement */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <fieldset className="fieldset">
            <label htmlFor={id("taskType")} className="fieldset-legend text-sm">
              Task type
              <InferredBadge show={inferred.has("taskType")} />
            </label>
            <select
              id={id("taskType")}
              value={line.taskType}
              onChange={(e) =>
                onChange(line.uid, { taskType: e.target.value as TaskType })
              }
              className="select w-full"
            >
              {TASK_TYPES.map((task) => (
                <option key={task} value={task}>
                  {TASK_LABELS[task]}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset">
            <label
              htmlFor={id("qualityRequirement")}
              className="fieldset-legend text-sm"
            >
              Quality requirement
              <InferredBadge show={inferred.has("qualityRequirement")} />
            </label>
            <select
              id={id("qualityRequirement")}
              value={line.qualityRequirement}
              onChange={(e) =>
                onChange(line.uid, {
                  qualityRequirement: e.target.value as QualityRequirement,
                })
              }
              className="select w-full"
            >
              {QUALITY_REQUIREMENTS.map((req) => (
                <option key={req} value={req}>
                  {QUALITY_LABELS[req]}
                </option>
              ))}
            </select>
          </fieldset>
        </div>

        {/* Row 4: Caching & batch share sliders */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 pt-1">
          <fieldset className="fieldset">
            <div className="flex items-center justify-between">
              <label
                htmlFor={id("cachedPrefixShare")}
                className="fieldset-legend text-sm py-0"
              >
                Repeated input prefix
                <InferredBadge show={inferred.has("cachedPrefixShare")} />
              </label>
              <span className="font-mono text-sm font-semibold">
                {cachedPct}%
              </span>
            </div>
            <input
              id={id("cachedPrefixShare")}
              type="range"
              min={0}
              max={100}
              step={5}
              value={cachedPct}
              onChange={(e) =>
                onChange(line.uid, {
                  cachedPrefixShare: Number(e.target.value) / 100,
                })
              }
              className="range range-primary range-sm w-full mt-1"
            />
            <p className="label text-xs text-base-content/70">
              System prompt or shared context reused across requests (for prompt caching).
            </p>
          </fieldset>

          <fieldset className="fieldset">
            <div className="flex items-center justify-between">
              <label
                htmlFor={id("batchableShare")}
                className="fieldset-legend text-sm py-0"
              >
                Can wait up to 24 hours
                <InferredBadge show={inferred.has("batchableShare")} />
              </label>
              <span className="font-mono text-sm font-semibold">
                {batchPct}%
              </span>
            </div>
            <input
              id={id("batchableShare")}
              type="range"
              min={0}
              max={100}
              step={5}
              value={batchPct}
              onChange={(e) =>
                onChange(line.uid, {
                  batchableShare: Number(e.target.value) / 100,
                })
              }
              className="range range-primary range-sm w-full mt-1"
            />
            <p className="label text-xs text-base-content/70">
              Offline, nightly, or async traffic eligible for batch / off-peak pricing.
            </p>
          </fieldset>
        </div>
      </div>
    </section>
  );
}
