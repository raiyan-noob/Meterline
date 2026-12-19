"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  parseUsageCsv,
  SAMPLE_USAGE_CSV,
  type CsvImportSummary,
} from "@/lib/intake/csvImport";

interface CsvUsageImportProps {
  onImported: (summary: CsvImportSummary) => void;
}

export function CsvUsageImport({ onImported }: CsvUsageImportProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    try {
      const text = await file.text();
      const result = parseUsageCsv(text);
      if (!result.ok) {
        setError(result.reason);
        return;
      }
      onImported(result.data);
    } catch {
      setError("Could not read that CSV file. Please try exporting again.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleLoadSample() {
    setError(null);
    const result = parseUsageCsv(SAMPLE_USAGE_CSV);
    if (result.ok) {
      onImported(result.data);
    }
  }

  return (
    <div className="rounded-box border border-dashed border-base-300 bg-base-200/50 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-base-content">
            Or import an OpenAI / Anthropic usage CSV
          </p>
          <p className="text-xs text-base-content/75">
            Parsed 100% locally in your browser — raw CSV files are never uploaded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            id="usage-csv-upload"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor="usage-csv-upload"
            className="btn btn-outline btn-xs cursor-pointer bg-base-100/80 hover:bg-base-100"
          >
            Upload CSV
          </label>
          <button
            type="button"
            onClick={handleLoadSample}
            className="btn btn-ghost btn-xs"
          >
            Try sample CSV
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
