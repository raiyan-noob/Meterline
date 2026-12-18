import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockCheckRateLimit = vi.fn();
const mockGetReportById = vi.fn();
const mockSendReportLinkEmail = vi.fn();
const mockInsert = vi.fn();
const mockFrom = vi.fn(() => ({ insert: mockInsert }));

vi.mock("@/lib/server/rateLimit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/server/rateLimit")>(
    "@/lib/server/rateLimit",
  );
  return {
    ...actual,
    checkRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
  };
});

vi.mock("@/lib/server/reports", () => ({
  getReportById: (...args: unknown[]) => mockGetReportById(...args),
}));

vi.mock("@/lib/server/email", () => ({
  sendReportLinkEmail: (...args: unknown[]) => mockSendReportLinkEmail(...args),
}));

vi.mock("@/lib/server/supabase", () => ({
  getSupabaseAdmin: () => ({ from: mockFrom }),
}));

import { POST } from "@/app/api/leads/route";

function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "203.0.113.88",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/leads", () => {
  beforeEach(() => {
    mockCheckRateLimit.mockReset();
    mockGetReportById.mockReset();
    mockSendReportLinkEmail.mockReset();
    mockInsert.mockReset();
    mockFrom.mockClear();
  });

  it("rejects invalid JSON, bad emails, and invalid spend bands with 400", async () => {
    expect((await POST(makeRequest("{bad"))).status).toBe(400);
    expect((await POST(makeRequest({ email: "not-an-email" }))).status).toBe(
      400,
    );
    expect(
      (
        await POST(
          makeRequest({ email: "eng@acme.com", spendBand: "100k-999k" }),
        )
      ).status,
    ).toBe(400);

    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("silently drops honeypot submissions with 200 without calling rate limit or DB", async () => {
    const res = await POST(
      makeRequest({
        email: "bot@spam.example",
        website: "https://spam.example",
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("enforces rate limit (429 / 503) before inserting into leads", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: false });
    const limited = await POST(makeRequest({ email: "eng@acme.com" }));
    expect(limited.status).toBe(429);
    expect(mockCheckRateLimit).toHaveBeenCalledWith({
      route: "leads",
      ip: "203.0.113.88",
      limit: 10,
      windowSeconds: 3600,
    });

    mockCheckRateLimit.mockResolvedValueOnce({
      allowed: false,
      error: "DB down",
    });
    const unavailable = await POST(makeRequest({ email: "eng@acme.com" }));
    expect(unavailable.status).toBe(503);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("inserts a normalized lead linked to an existing report, emails the link, and returns 201", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true });
    mockGetReportById.mockResolvedValueOnce({
      id: "Ab12Cd34Ef",
      annualSavings: 14_400,
      result: { monthlySavings: 1_200, savingsBand: "high" },
    });
    mockInsert.mockResolvedValueOnce({ error: null });
    mockSendReportLinkEmail.mockResolvedValueOnce({ sent: true });

    const res = await POST(
      makeRequest({
        email: "  Alex@Acme.COM ",
        reportId: "Ab12Cd34Ef",
        company: "Acme Corp",
        role: "VP Engineering",
        spendBand: "10k-50k",
        wantsCall: true,
        priceAlerts: false,
        website: "",
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(json).toEqual({ ok: true, emailSent: true });
    expect(mockFrom).toHaveBeenCalledWith("leads");
    expect(mockInsert).toHaveBeenCalledWith({
      report_id: "Ab12Cd34Ef",
      email: "alex@acme.com",
      company: "Acme Corp",
      role: "VP Engineering",
      spend_band: "10k-50k",
      wants_call: true,
      price_alerts: false,
    });
    expect(mockSendReportLinkEmail).toHaveBeenCalledWith({
      to: "alex@acme.com",
      reportId: "Ab12Cd34Ef",
      annualSavings: 14_400,
      monthlySavings: 1_200,
      savingsBand: "high",
      wantsCall: true,
      priceAlerts: false,
    });
  });

  it("still saves the lead and returns 201 when email delivery fails", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true });
    mockGetReportById.mockResolvedValueOnce({
      id: "Ab12Cd34Ef",
      annualSavings: 1_200,
      result: { monthlySavings: 100, savingsBand: "normal" },
    });
    mockInsert.mockResolvedValueOnce({ error: null });
    mockSendReportLinkEmail.mockResolvedValueOnce({
      sent: false,
      reason: "Email delivery temporarily failed.",
    });

    const res = await POST(
      makeRequest({ email: "alex@acme.com", reportId: "Ab12Cd34Ef" }),
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json).toEqual({ ok: true, emailSent: false });
    expect(mockInsert).toHaveBeenCalledTimes(1);
  });

  it("returns a safe 500 error without leaking DB internals on insert failure", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ allowed: true });
    mockInsert.mockResolvedValueOnce({
      error: { code: "23514", message: "violates check constraint leads_email" },
    });

    const res = await POST(makeRequest({ email: "alex@acme.com" }));
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.ok).toBe(false);
    expect(json.error).not.toContain("23514");
    expect(json.error).not.toContain("constraint");
  });
});
