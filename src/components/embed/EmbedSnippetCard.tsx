"use client";

import { useState } from "react";

export function EmbedSnippetCard({ siteUrl }: { siteUrl: string }) {
  const [copied, setCopied] = useState(false);
  const cleanOrigin = siteUrl.replace(/\/+$/, "");
  const snippet = `<script src="${cleanOrigin}/embed.js" async></script>`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; user can select from <code>
    }
  }

  return (
    <section
      aria-labelledby="embed-widget-heading"
      className="card meterline-surface border border-base-300/80 shadow-sm"
    >
      <div className="card-body gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="embed-widget-heading" className="text-base font-bold">
              Embed this calculator in your blog or docs
            </h2>
            <p className="text-xs text-base-content/75">
              Drop one script tag into any post — auto-resizes cleanly in a sandboxed iframe.
            </p>
          </div>
          <a
            href="/embed"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-xs"
          >
            Preview widget ↗
          </a>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <code className="flex-1 overflow-x-auto rounded-box bg-base-200/80 border border-base-300 px-3 py-2 font-mono text-xs select-all">
            {snippet}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className={`btn btn-sm shrink-0 ${copied ? "btn-success" : "btn-outline"}`}
          >
            {copied ? "Copied snippet" : "Copy tag"}
          </button>
        </div>
      </div>
    </section>
  );
}
