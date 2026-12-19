"use client";

import { useEffect, useState } from "react";
import { calculate } from "@/lib/engine/calculate";
import { formatUsd } from "@/lib/format";
import { getModel, modelsByProvider, PRICING_VERSION } from "@/lib/pricing/catalog";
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
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification",
  summarisation: "Summarisation",
  code: "Code",
  rag: "RAG / Q&A",
  agentic: "Agentic",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough",
  cheapest: "Cheapest",
};

export function EmbedCalculator({ siteUrl }: { siteUrl: string }) {
  const [provider, setProvider] = useState<Provider>("openai");
  const [modelId, setModelId] = useState<string>("gpt-6.3-astra");
  const [requestsPerMonth, setRequestsPerMonth] = useState<number>(50_000);
  const [avgInputTokens, setAvgInputTokens] = useState<number>(1_000);
  const [avgOutputTokens, setAvgOutputTokens] = useState<number>(300);
  const [taskType, setTaskType] = useState<TaskType>("chat");
  const [qualityRequirement, setQualityRequirement] =
    useState<QualityRequirement>("good_enough");
  const [cachedPct, setCachedPct] = useState<number>(30);
  const [batchPct, setBatchPct] = useState<number>(0);

  const models = modelsByProvider(provider);
  const safeModelId = getModel(modelId) ? modelId : (models[0]?.id ?? "gpt-6.3-astra");

  const report = calculate({
    lines: [
      {
        label: "Embedded workload",
        modelId: safeModelId,
        requestsPerMonth: Math.max(0, requestsPerMonth || 0),
        avgInputTokens: Math.max(0, avgInputTokens || 0),
        avgOutputTokens: Math.max(0, avgOutputTokens || 0),
        taskType,
        qualityRequirement,
        cachedPrefixShare: cachedPct / 100,
        batchableShare: batchPct / 100,
      },
    ],
  });

  const lineResult = report.lines[0];

  // Auto-notify parent page height for responsive iframe sizing via public/embed.js
  useEffect(() => {
    function postHeight() {
      if (window.parent === window) return;
      const height = document.documentElement.scrollHeight;
      window.parent.postMessage({ type: "meterline:resize", height }, "*");
    }
    postHeight();
    const observer = new ResizeObserver(postHeight);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [report.annualSavings]);

  function handleProviderChange(next: Provider) {
    setProvider(next);
    const nextModels = modelsByProvider(next);
    if (nextModels[0]) setModelId(nextModels[0].id);
  }

  const fullAppUrl = siteUrl.replace(/\/+$/, "");

  return (
    <div className="w-full max-w-xl mx-auto p-3 sm:p-4">
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 pb-2.5">
            <div>
              <h1 className="text-base font-bold leading-tight">
                Meterline LLM Cost Calculator
              </h1>
              <p className="text-xs text-base-content/75">
                Official list rates checked {PRICING_VERSION}
              </p>
            </div>
            <a
              href={fullAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-xs"
            >
              Full multi-line tool →
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-provider" className="fieldset-legend text-xs">
                Provider
              </label>
              <select
                id="embed-provider"
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as Provider)}
                className="select select-sm w-full min-w-0"
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {PROVIDER_LABELS[p]}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-model" className="fieldset-legend text-xs">
                Current model
              </label>
              <select
                id="embed-model"
                value={safeModelId}
                onChange={(e) => setModelId(e.target.value)}
                className="select select-sm w-full min-w-0"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </fieldset>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-requests" className="fieldset-legend text-xs">
                Requests / mo
              </label>
              <input
                id="embed-requests"
                type="number"
                min={0}
                max={1_000_000_000}
                step={5000}
                value={requestsPerMonth}
                onChange={(e) => setRequestsPerMonth(Math.max(0, Number(e.target.value) || 0))}
                className="input input-sm w-full"
              />
            </fieldset>

            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-in" className="fieldset-legend text-xs">
                Avg input tok
              </label>
              <input
                id="embed-in"
                type="number"
                min={0}
                max={2_000_000}
                step={100}
                value={avgInputTokens}
                onChange={(e) => setAvgInputTokens(Math.max(0, Number(e.target.value) || 0))}
                className="input input-sm w-full"
              />
            </fieldset>

            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-out" className="fieldset-legend text-xs">
                Avg output tok
              </label>
              <input
                id="embed-out"
                type="number"
                min={0}
                max={200_000}
                step={50}
                value={avgOutputTokens}
                onChange={(e) => setAvgOutputTokens(Math.max(0, Number(e.target.value) || 0))}
                className="input input-sm w-full"
              />
            </fieldset>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-task" className="fieldset-legend text-xs">
                Task type
              </label>
              <select
                id="embed-task"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="select select-sm w-full min-w-0"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TASK_LABELS[t]}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset className="fieldset min-w-0">
              <label htmlFor="embed-quality" className="fieldset-legend text-xs">
                Quality bar
              </label>
              <select
                id="embed-quality"
                value={qualityRequirement}
                onChange={(e) =>
                  setQualityRequirement(e.target.value as QualityRequirement)
                }
                className="select select-sm w-full min-w-0"
              >
                {QUALITY_REQUIREMENTS.map((q) => (
                  <option key={q} value={q}>
                    {QUALITY_LABELS[q]}
                  </option>
                ))}
              </select>
            </fieldset>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <fieldset className="fieldset min-w-0">
              <div className="flex justify-between text-xs">
                <label htmlFor="embed-cache" className="font-medium">
                  Repeated prefix
                </label>
                <span className="font-mono">{cachedPct}%</span>
              </div>
              <input
                id="embed-cache"
                type="range"
                min={0}
                max={100}
                step={5}
                value={cachedPct}
                onChange={(e) => setCachedPct(Number(e.target.value))}
                className="range range-primary range-xs w-full"
              />
            </fieldset>

            <fieldset className="fieldset min-w-0">
              <div className="flex justify-between text-xs">
                <label htmlFor="embed-batch" className="font-medium">
                  Batchable (24h)
                </label>
                <span className="font-mono">{batchPct}%</span>
              </div>
              <input
                id="embed-batch"
                type="range"
                min={0}
                max={100}
                step={5}
                value={batchPct}
                onChange={(e) => setBatchPct(Number(e.target.value))}
                className="range range-primary range-xs w-full"
              />
            </fieldset>
          </div>

          {/* Instant output strip */}
          <div className="rounded-box bg-base-200/80 border border-base-300 p-3.5 space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-base-content/75">
                  Current
                </p>
                <p className="font-mono text-base font-bold">
                  {formatUsd(report.currentMonthly)}/mo
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-base-content/75">
                  Optimised
                </p>
                <p className="font-mono text-base font-bold">
                  {formatUsd(report.optimisedMonthly)}/mo
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-base-content/75">
                  Annual savings
                </p>
                <p
                  className={`font-mono text-base font-bold ${
                    report.monthlySavings >= 50 ? "text-success" : ""
                  }`}
                >
                  {formatUsd(report.annualSavings)}/yr
                </p>
              </div>
            </div>
            {lineResult && (
              <p className="text-xs text-base-content/80 leading-relaxed border-t border-base-300/70 pt-2">
                {lineResult.reason}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
