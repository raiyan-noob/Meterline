import type { Metadata } from "next";
import { EmbedCalculator } from "@/components/embed/EmbedCalculator";

export const metadata: Metadata = {
  title: "Meterline Embeddable LLM Cost Calculator",
  description:
    "Drop-in LLM API cost calculator comparing official list pricing, caching, batch, and routing across 6 providers.",
  robots: { index: false, follow: true },
};

export default function EmbedPage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <main className="min-h-screen bg-transparent">
      <EmbedCalculator siteUrl={siteUrl} />
    </main>
  );
}
