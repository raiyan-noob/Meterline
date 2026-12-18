import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockEmailsSend = vi.fn();

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = {
      send: (...args: unknown[]) => mockEmailsSend(...args),
    };
  },
}));

import { sendReportLinkEmail } from "@/lib/server/email";

const ORIGINAL_ENV = { ...process.env };

describe("sendReportLinkEmail", () => {
  beforeEach(() => {
    mockEmailsSend.mockReset();
    process.env = {
      ...ORIGINAL_ENV,
      RESEND_API_KEY: "re_test_key",
      EMAIL_FROM: "Meterline <onboarding@resend.dev>",
      NEXT_PUBLIC_SITE_URL: "https://meterline.example",
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("returns sent:false safely without throwing when RESEND_API_KEY is missing", async () => {
    delete process.env.RESEND_API_KEY;

    const result = await sendReportLinkEmail({
      to: "eng@acme.com",
      reportId: "Ab12Cd34Ef",
      annualSavings: 14_400,
      monthlySavings: 1_200,
      savingsBand: "high",
    });

    expect(result.sent).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("sends HTML + text email containing the canonical report URL via Resend", async () => {
    mockEmailsSend.mockResolvedValueOnce({ data: { id: "em_123" }, error: null });

    const result = await sendReportLinkEmail({
      to: "eng@acme.com",
      reportId: "Ab12Cd34Ef",
      annualSavings: 14_400,
      monthlySavings: 1_200,
      savingsBand: "high",
      wantsCall: true,
    });

    expect(result).toEqual({ sent: true });
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);

    const payload = mockEmailsSend.mock.calls[0][0] as {
      from: string;
      to: string;
      subject: string;
      html: string;
      text: string;
    };
    expect(payload.from).toBe("Meterline <onboarding@resend.dev>");
    expect(payload.to).toBe("eng@acme.com");
    expect(payload.subject).toContain("$14,400/yr");
    expect(payload.html).toContain("https://meterline.example/r/Ab12Cd34Ef");
    expect(payload.text).toContain("https://meterline.example/r/Ab12Cd34Ef");
  });

  it("returns sent:false without throwing when Resend errors or throws", async () => {
    mockEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { message: "rate limited" },
    });
    const apiErr = await sendReportLinkEmail({
      to: "eng@acme.com",
      reportId: "Ab12Cd34Ef",
      annualSavings: 0,
      monthlySavings: 0,
      savingsBand: "efficient",
      priceAlerts: true,
    });
    expect(apiErr.sent).toBe(false);

    mockEmailsSend.mockRejectedValueOnce(new Error("network down"));
    const netErr = await sendReportLinkEmail({
      to: "eng@acme.com",
      reportId: "Ab12Cd34Ef",
      annualSavings: 1200,
      monthlySavings: 100,
      savingsBand: "normal",
    });
    expect(netErr.sent).toBe(false);
  });
});
