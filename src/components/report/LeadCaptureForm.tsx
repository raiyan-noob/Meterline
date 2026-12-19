"use client";

import { useState, type FormEvent } from "react";
import type { SavingsBand } from "@/lib/engine/types";
import { SPEND_BANDS, type SpendBand } from "@/lib/leads/schema";

const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  "<1k": "Under $1,000 / month",
  "1k-10k": "$1,000 – $10,000 / month",
  "10k-50k": "$10,000 – $50,000 / month",
  "50k+": "$50,000+ / month",
};

interface LeadCaptureFormProps {
  reportId: string;
  savingsBand: SavingsBand;
}

type LeadApiResponse =
  | { ok: true; emailSent?: boolean }
  | { ok: false; error?: string };

export function LeadCaptureForm({
  reportId,
  savingsBand,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand | "">("");
  const [wantsCall, setWantsCall] = useState(savingsBand === "high");
  const [priceAlerts, setPriceAlerts] = useState(savingsBand === "efficient");
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    email: string;
    emailSent: boolean;
  } | null>(null);

  const heading =
    savingsBand === "high"
      ? "Email this report or talk to Meterline"
      : savingsBand === "efficient"
        ? "Get notified when model prices drop"
        : "Email this report to yourself or your team";

  const subheading =
    savingsBand === "high"
      ? "Get the permanent report link in your inbox and optionally book a 15-minute committed-capacity review."
      : savingsBand === "efficient"
        ? "Save this link to your inbox. We'll only alert you if a newer or cheaper model beats your current setup."
        : "Keep a permanent link to this breakdown in your inbox, with optional price-drop alerts.";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: trimmedEmail,
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          wantsCall,
          priceAlerts,
          website,
        }),
      });

      let payload: LeadApiResponse | null = null;
      try {
        payload = (await response.json()) as LeadApiResponse;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.ok) {
        const message =
          payload && !payload.ok && typeof payload.error === "string"
            ? payload.error
            : "Could not save your request right now. Please try again.";
        setError(message);
        return;
      }

      setSubmitted({
        email: trimmedEmail,
        emailSent: Boolean(payload.emailSent),
      });
    } catch {
      setError("Network error while saving your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="lead-capture"
      aria-labelledby="lead-capture-heading"
      className="card meterline-surface border border-base-300/80 shadow-sm hover:border-primary/35 scroll-mt-24"
    >
      <div className="card-body gap-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h2 id="lead-capture-heading" className="text-xl font-bold">
            {heading}
          </h2>
          <p className="text-sm text-base-content/75">{subheading}</p>
        </div>

        {submitted ? (
          <div
            role="status"
            aria-live="polite"
            className="alert alert-success alert-soft text-sm"
          >
            <div className="space-y-1">
              <p className="font-semibold">
                {submitted.emailSent
                  ? `Sent! We emailed your report link to ${submitted.email}.`
                  : `Saved for ${submitted.email}.`}
              </p>
              <p className="text-base-content/80">
                {submitted.emailSent
                  ? "Check your inbox (or spam folder) for the direct link to this report."
                  : "Your request is recorded, though email delivery isn't available right now — use the Copy link button at the top of this page to keep your report URL."}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Invisible honeypot field for spam bots */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="lead-website">Website</label>
              <input
                id="lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <fieldset className="fieldset">
                <label htmlFor="lead-email" className="fieldset-legend text-sm">
                  Work email <span className="text-error">*</span>
                </label>
                <input
                  id="lead-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={254}
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={submitting}
                  className="input w-full"
                />
              </fieldset>

              <fieldset className="fieldset">
                <label htmlFor="lead-company" className="fieldset-legend text-sm">
                  Company <span className="text-xs font-normal text-base-content/75">(optional)</span>
                </label>
                <input
                  id="lead-company"
                  name="company"
                  type="text"
                  autoComplete="organization"
                  maxLength={120}
                  placeholder="Acme Inc."
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  disabled={submitting}
                  className="input w-full"
                />
              </fieldset>

              <fieldset className="fieldset">
                <label htmlFor="lead-role" className="fieldset-legend text-sm">
                  Role <span className="text-xs font-normal text-base-content/75">(optional)</span>
                </label>
                <input
                  id="lead-role"
                  name="role"
                  type="text"
                  autoComplete="organization-title"
                  maxLength={80}
                  placeholder="e.g. Staff Engineer, CTO"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={submitting}
                  className="input w-full"
                />
              </fieldset>

              <fieldset className="fieldset">
                <label
                  htmlFor="lead-spend-band"
                  className="fieldset-legend text-sm"
                >
                  Total monthly LLM spend{" "}
                  <span className="text-xs font-normal text-base-content/75">(optional)</span>
                </label>
                <select
                  id="lead-spend-band"
                  name="spendBand"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value as SpendBand | "")}
                  disabled={submitting}
                  className="select w-full"
                >
                  <option value="">Prefer not to say</option>
                  {SPEND_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {SPEND_BAND_LABELS[band]}
                    </option>
                  ))}
                </select>
              </fieldset>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm mt-0.5"
                  checked={wantsCall}
                  onChange={(e) => setWantsCall(e.target.checked)}
                  disabled={submitting}
                />
                <span>
                  I&apos;d like a 15-minute Meterline call about committed
                  capacity (flat 20% off list rates)
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm mt-0.5"
                  checked={priceAlerts}
                  onChange={(e) => setPriceAlerts(e.target.checked)}
                  disabled={submitting}
                />
                <span>
                  Notify me when official provider prices drop for this workload
                </span>
              </label>
            </div>

            {error && (
              <div role="alert" className="alert alert-error alert-soft text-sm">
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-base-content/75">
                Stored privately — your email is never shown on this public
                report link.
              </p>
              <button
                type="submit"
                className="btn btn-primary meterline-cta"
                disabled={submitting}
              >
                {submitting && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                {submitting ? "Sending..." : "Send report link"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
