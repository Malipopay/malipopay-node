import type { ApiResponse } from "./types/common";
import {
  MaliPoPayError,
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
  timeout: number;
  retries: number;
}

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
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      this.config.timeout
    );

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
          attempt < this.config.retries &&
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

      if (err instanceof MaliPoPayError) {
        throw err;
      }

      if (
        err instanceof Error &&
        (err.name === "AbortError" || err.name === "TimeoutError")
      ) {
        if (attempt < this.config.retries) {
          const delay = Math.min(1000 * 2 ** attempt, 10000);
          await this.sleep(delay);
          return this.request<T>(url, init, attempt + 1);
        }
        throw new ConnectionError(`Request timed out after ${this.config.timeout}ms`);
      }

      throw new ConnectionError(
        err instanceof Error ? err.message : "Unknown network error"
      );
    }
  }

  private async handleErrorResponse(response: Response): Promise<MaliPoPayError> {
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

  private isRetryable(status: number): boolean {
    return status === 429 || status >= 500;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
