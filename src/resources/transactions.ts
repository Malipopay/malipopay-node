import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
import type {
  TransactionResponse,
  TransactionSearchParams,
  TransactionSearchResult,
} from "../types/transactions";

export class Transactions {
  constructor(private readonly http: HttpClient) {}

  async list(params?: Record<string, unknown>): Promise<TransactionResponse[]> {
    return this.http.get("/api/v1/transactions", params);
  }

  async get(id: string): Promise<TransactionResponse> {
    return this.http.get(`/api/v1/transactions/${encodeURIComponent(id)}`);
  }

  async search(params: TransactionSearchParams): Promise<TransactionSearchResult> {
    return this.http.get("/api/v1/transactions/search", params as Record<string, unknown>);
  }

  async paginate(params?: Record<string, unknown>): Promise<PaginatedResponse<TransactionResponse>> {
    return this.http.get("/api/v1/transactions/pagination", params);
  }

  async tariffs(): Promise<unknown> {
    return this.http.get("/api/v1/transactions/tariffs");
  }
}
