import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  DEFAULT_DAILY_CAP_USD,
  HARD_MAX_DAILY_CAP_USD,
  resolveDailyCapUsd,
} from "@/lib/server/budget";
import { getClientIp } from "@/lib/server/ip";
import { readPositiveIntEnv } from "@/lib/server/rateLimit";

describe("server abuse-protection helpers", () => {
  it("extracts client IP with Vercel header precedence and sanitizes length", () => {
    const reqVercel = new Request("http://localhost/api/intake", {
      headers: {
        "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
        "x-forwarded-for": "198.51.100.2",
      },
    });
    expect(getClientIp(reqVercel)).toBe("203.0.113.10");

    const reqForwarded = new Request("http://localhost/api/intake", {
      headers: { "x-forwarded-for": " 198.51.100.7 , 10.0.0.2 " },
    });
    expect(getClientIp(reqForwarded)).toBe("198.51.100.7");

    const reqEmpty = new Request("http://localhost/api/intake");
    expect(getClientIp(reqEmpty)).toBe("unknown");

    const reqLong = new Request("http://localhost/api/intake", {
      headers: { "x-real-ip": "a".repeat(200) },
    });
    expect(getClientIp(reqLong).length).toBe(64);
  });

  it("clamps LLM daily spend cap to the $5.00 hard ceiling and falls back safely", () => {
    expect(resolveDailyCapUsd(undefined)).toBe(DEFAULT_DAILY_CAP_USD);
    expect(resolveDailyCapUsd("2.50")).toBe(2.5);
    expect(resolveDailyCapUsd("50.00")).toBe(HARD_MAX_DAILY_CAP_USD);
    expect(resolveDailyCapUsd("-5")).toBe(DEFAULT_DAILY_CAP_USD);
    expect(resolveDailyCapUsd("not-a-number")).toBe(DEFAULT_DAILY_CAP_USD);
  });

  it("parses positive integer env limits with safe fallbacks", () => {
    expect(readPositiveIntEnv("5", 10)).toBe(5);
    expect(readPositiveIntEnv("0", 10)).toBe(10);
    expect(readPositiveIntEnv("-3", 10)).toBe(10);
    expect(readPositiveIntEnv(undefined, 10)).toBe(10);
  });
});
