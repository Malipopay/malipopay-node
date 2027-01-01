import type { ApiResponse } from "./types/common";
import {
  MalipopayError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ApiError,
  ConnectionError,
} from "./errors";

export interface HttpClientConfig {
  baseUrl: string;
  apiKey: string;
  /** For every call. Left out: 30 s for a read, 65 s for the rest. */
  timeout?: number;
  /** For reads only. Everything else is sent once. */
  retries?: number;
}

const DEFAULT_READ_RETRIES = 2;
const DEFAULT_READ_TIMEOUT = 30_000;
/**
 * The server gives up after 60 seconds and says so with a 504. Waiting a little
 * longer gets that answer, instead of both sides giving up at the same moment.
 */
const DEFAULT_SEND_TIMEOUT = 65_000;

/**
 * Whether a request only reads, so that sending it again changes nothing.
 *
 * The HTTP method is not enough: GET /payment/retry/:reference sends the payer
 * a new prompt. PUT is no safer than POST here: PUT /payment makes a payment.
 */
const isRead = (method: string | undefined, url: string): boolean =>
  method === "GET" && !new URL(url).pathname.includes("/payment/retry/");

/**
 * What to tell the merchant when no answer came back. The request may have
 * been carried out, and sending it again can prompt the payer a second time.
 */
const unansweredAdvice = (method: string | undefined, url: string): string => {
  if (isRead(method, url)) return "";
  return new URL(url).pathname.includes("/payment")
    ? ". The payment may exist: check its status by reference before trying again."
    : ". The request may have been carried out: check before trying again.";
};

export class HttpClient {
  private readonly config: HttpClientConfig;

  constructor(config: HttpClientConfig) {
    this.config = config;
  }

  async get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    const url = this.buildUrl(path, params);
    return this.request<T>(url, { method: "GET" });
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    const url = this.buildUrl(path);
    return this.request<T>(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    const url = this.buildUrl(path);
    return this.request<T>(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(path: string): Promise<T> {
    const url = this.buildUrl(path);
    return this.request<T>(url, { method: "DELETE" });
  }

  private buildUrl(
    path: string,
    params?: Record<string, unknown>
  ): string {
    const url = new URL(path, this.config.baseUrl);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async request<T>(
    url: string,
    init: RequestInit,
    attempt = 0
  ): Promise<T> {
    const retries = this.retriesFor(init.method, url);
    const timeout = this.timeoutFor(init.method, url);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: {
          ...init.headers,
          apiToken: this.config.apiKey,
          Accept: "application/json",
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await this.handleErrorResponse(response);

        if (
          attempt < retries &&
          this.isRetryable(response.status)
        ) {
          const delay = Math.min(1000 * 2 ** attempt, 10000);
          await this.sleep(delay);
          return this.request<T>(url, init, attempt + 1);
        }

        throw error;
      }

      const json = (await response.json()) as ApiResponse<T>;
      return json.data !== undefined ? json.data : (json as unknown as T);
    } catch (err) {
      clearTimeout(timeoutId);

      if (err instanceof MalipopayError) {
        throw err;
      }

      if (
        err instanceof Error &&
        (err.name === "AbortError" || err.name === "TimeoutError")
      ) {
        if (attempt < retries) {
          const delay = Math.min(1000 * 2 ** attempt, 10000);
          await this.sleep(delay);
          return this.request<T>(url, init, attempt + 1);
        }
        throw new ConnectionError(
          `Request timed out after ${timeout}ms${unansweredAdvice(init.method, url)}`
        );
      }

      throw new ConnectionError(
        (err instanceof Error ? err.message : "Unknown network error") +
          unansweredAdvice(init.method, url)
      );
    }
  }

  private async handleErrorResponse(response: Response): Promise<MalipopayError> {
    let body: { message?: string; details?: string; code?: number } = {};
    try {
      body = await response.json() as typeof body;
    } catch {
      // response body is not JSON
    }

    const message = body.message || response.statusText;

    switch (response.status) {
      case 401:
        return new AuthenticationError(message);
      case 403:
        return new PermissionError(message);
      case 404:
        return new NotFoundError(message);
      case 422:
        return new ValidationError(message);
      case 429: {
        const retryAfter = response.headers.get("retry-after");
        return new RateLimitError(
          message,
          retryAfter ? parseInt(retryAfter, 10) : undefined
        );
      }
      default:
        return new ApiError(message, response.status, body.code);
    }
  }

  /**
   * A 429 follows the same rule. Nothing is created when the rate limit answers,
   * but it asks for a 60 second wait, so repeating after 1 and 2 seconds only
   * adds refused requests. On payments.retry it means a prompt is already out.
   */
  private retriesFor(method: string | undefined, url: string): number {
    return isRead(method, url) ? this.config.retries ?? DEFAULT_READ_RETRIES : 0;
  }

  private timeoutFor(method: string | undefined, url: string): number {
    return this.config.timeout ?? (isRead(method, url) ? DEFAULT_READ_TIMEOUT : DEFAULT_SEND_TIMEOUT);
  }

  private isRetryable(status: number): boolean {
    return status === 429 || status >= 500;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
