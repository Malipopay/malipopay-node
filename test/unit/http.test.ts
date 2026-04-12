import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { HttpClient } from "../../src/http";
import {
  AuthenticationError,
  NotFoundError,
  ConnectionError,
} from "../../src/errors";

describe("HttpClient", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  function mockFetch(
    status: number,
    body: unknown,
    headers?: Record<string, string>
  ) {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      statusText: "Test",
      headers: {
        get: (name: string) => headers?.[name.toLowerCase()] ?? null,
      },
      json: () => Promise.resolve(body),
    } as unknown as Response);
  }

  it("should make GET request with apiToken header", async () => {
    mockFetch(200, { success: true, code: 200, message: "ok", data: { id: 1 } });
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "my-key",
      timeout: 5000,
      retries: 0,
    });

    const result = await client.get("/api/v1/test");
    expect(result).toEqual({ id: 1 });

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(call[0]).toBe("https://api.test.com/api/v1/test");
    expect(call[1].headers.apiToken).toBe("my-key");
  });

  it("should append query params for GET", async () => {
    mockFetch(200, { success: true, code: 200, message: "ok", data: [] });
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "key",
      timeout: 5000,
      retries: 0,
    });

    await client.get("/api/v1/test", { page: 1, limit: 10, empty: undefined });
    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(call[0]).toContain("page=1");
    expect(call[0]).toContain("limit=10");
    expect(call[0]).not.toContain("empty");
  });

  it("should make POST request with JSON body", async () => {
    mockFetch(200, { success: true, code: 200, message: "ok", data: { ref: "PAY-1" } });
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "key",
      timeout: 5000,
      retries: 0,
    });

    const result = await client.post("/api/v1/payment", { amount: 1000 });
    expect(result).toEqual({ ref: "PAY-1" });

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(call[1].method).toBe("POST");
    expect(call[1].body).toBe('{"amount":1000}');
  });

  it("should throw AuthenticationError on 401", async () => {
    mockFetch(401, { message: "Bad key" });
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "bad-key",
      timeout: 5000,
      retries: 0,
    });

    await expect(client.get("/test")).rejects.toThrow(AuthenticationError);
  });

  it("should throw NotFoundError on 404", async () => {
    mockFetch(404, { message: "Not found" });
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "key",
      timeout: 5000,
      retries: 0,
    });

    await expect(client.get("/missing")).rejects.toThrow(NotFoundError);
  });

  it("should return full response when data field is absent", async () => {
    const response = { success: true, code: 200, message: "ok" };
    mockFetch(200, response);
    const client = new HttpClient({
      baseUrl: "https://api.test.com",
      apiKey: "key",
      timeout: 5000,
      retries: 0,
    });

    const result = await client.get("/test");
    expect(result).toEqual(response);
  });
});
