import type { HttpClient } from "../http";
import type { ApiResponse, PaginatedResponse } from "../types/common";
import type {
  TransactionResponse,
  TransactionSearchParams,
} from "../types/transactions";

export class Transactions {
  constructor(private readonly http: HttpClient) {}

  async list(params?: Record<string, unknown>): Promise<ApiResponse<TransactionResponse[]>> {
    return this.http.get("/api/v1/transactions", params);
  }

  async get(id: string): Promise<ApiResponse<TransactionResponse>> {
    return this.http.get(`/api/v1/transactions/${encodeURIComponent(id)}`);
  }

  async search(params: TransactionSearchParams): Promise<ApiResponse<TransactionResponse[]>> {
    return this.http.get("/api/v1/transactions/search", params as Record<string, unknown>);
  }

  async paginate(params?: Record<string, unknown>): Promise<PaginatedResponse<TransactionResponse>> {
    return this.http.get("/api/v1/transactions/pagination", params);
  }

  async tariffs(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/transactions/tariffs");
  }
}
