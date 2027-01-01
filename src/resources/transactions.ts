import { withDates, withSkip } from "../filters";
import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
import type {
  TransactionResponse,
  TransactionSearchParams,
  TransactionSearchResult,
} from "../types/transactions";

export class Transactions {
  constructor(private readonly http: HttpClient) {}

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async list(params?: Record<string, unknown>): Promise<TransactionResponse[]> {
    return this.http.get("/api/v1/transactions", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async get(id: string): Promise<TransactionResponse> {
    return this.http.get(`/api/v1/transactions/${encodeURIComponent(id)}`);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async search(params: TransactionSearchParams): Promise<TransactionSearchResult> {
    return this.http.get("/api/v1/transactions/search", withSkip(params));
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async paginate(params?: Record<string, unknown>): Promise<PaginatedResponse<TransactionResponse>> {
    return this.http.get("/api/v1/transactions/pagination", withDates(params));
  }

  /** The fee for an amount. The server needs all four, and refuses the call without them. */
  async tariffs(params?: {
    amount: number;
    provider: string;
    /** C2B: a customer pays you. B2C: you pay someone. */
    category: "C2B" | "B2C";
    /** "on" for the same network, "off" for another. */
    network: "on" | "off";
  }): Promise<unknown> {
    return this.http.get("/api/v1/transactions/tariffs", params);
  }
}
