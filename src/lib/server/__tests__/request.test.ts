import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { readBoundedJson } from "@/lib/server/request";

describe("readBoundedJson", () => {
  it("parses valid JSON within the byte limit", async () => {
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hello: "world" }),
    });

    const res = await readBoundedJson(req, 1024);
    expect(res).toEqual({ ok: true, data: { hello: "world" } });
  });

  it("rejects immediately with 413 when Content-Length exceeds maxBytes", async () => {
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "999999",
      },
      body: "{}",
    });

    const res = await readBoundedJson(req, 1024);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(413);
  });

  it("rejects with 413 when streamed body exceeds maxBytes even without Content-Length", async () => {
    const payload = JSON.stringify({ text: "x".repeat(2048) });
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });

    const res = await readBoundedJson(req, 512);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(413);
  });

  it("returns 400 on malformed JSON within the byte limit", async () => {
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not valid json",
    });

    const res = await readBoundedJson(req, 1024);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(400);
  });
});
