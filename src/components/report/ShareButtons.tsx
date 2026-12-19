"use client";

import { useEffect, useRef, useState } from "react";
import type { SavingsBand } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

interface ShareButtonsProps {
  reportId: string;
  annualSavings: number;
  savingsPercent: number;
  savingsBand: SavingsBand;
  siteUrl: string;
}

function buildShareText(
  annualSavings: number,
  savingsPercent: number,
  savingsBand: SavingsBand,
): string {
  if (savingsBand === "efficient") {
    return "Checked our LLM API workload on Meterline — turns out our setup is already running lean (< $50/mo left on the table).";
  }
  const pct = Math.round(savingsPercent);
  return `Ran our LLM workload through Meterline: could save ${formatUsd(annualSavings)}/yr (${pct}% lower) via model switching, prompt caching, and batch pricing.`;
}

export function ShareButtons({
  reportId,
  annualSavings,
  savingsPercent,
  savingsBand,
  siteUrl,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const canonicalUrl = `${siteUrl.replace(/\/+$/, "")}/r/${encodeURIComponent(reportId)}`;
  const shareText = buildShareText(annualSavings, savingsPercent, savingsBand);

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(canonicalUrl)}`;
  const linkedInHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl)}`;

  async function handleCopy() {
    const urlToCopy =
      typeof window !== "undefined" && window.location?.href
        ? window.location.href
        : canonicalUrl;

    setCopyFailed(false);

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        const input = document.createElement("textarea");
        input.value = urlToCopy;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(input);
        if (!ok) throw new Error("Copy failed");
      }

      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <div
      aria-label="Share this report"
      className="flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        onClick={handleCopy}
        className={`btn btn-sm transition-transform hover:-translate-y-0.5 ${
          copied ? "btn-success" : "btn-outline bg-base-100/75 hover:bg-base-100"
        }`}
      >
        {copied ? "Link copied" : "Copy link"}
      </button>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share this report on X (opens in a new tab)"
        className="btn btn-outline btn-sm bg-base-100/75 hover:bg-base-100 transition-transform hover:-translate-y-0.5"
      >
        Share on X
      </a>

      <a
        href={linkedInHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share this report on LinkedIn (opens in a new tab)"
        className="btn btn-outline btn-sm bg-base-100/75 hover:bg-base-100 transition-transform hover:-translate-y-0.5"
      >
        Share on LinkedIn
      </a>

      <span className="sr-only" aria-live="polite">
        {copied
          ? "Report link copied to clipboard."
          : copyFailed
            ? "Could not copy link automatically."
            : ""}
      </span>

      {copyFailed && (
        <span className="text-xs text-warning">
          Copy blocked by browser — copy the URL from your address bar.
        </span>
      )}
    </div>
  );
}
