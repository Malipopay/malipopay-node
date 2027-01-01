import { withSkip } from "../filters";
import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
import type { CreateProductParams, ProductResponse, UpdateProductParams } from "../types/products";

export class Products {
  constructor(private readonly http: HttpClient) {}

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async create(params: CreateProductParams): Promise<ProductResponse> {
    return this.http.post("/api/v1/product", params);
  }

  async list(params?: Record<string, unknown>): Promise<PaginatedResponse<ProductResponse>> {
    return this.http.get("/api/v1/product", withSkip(params));
  }

  async get(id: string): Promise<ProductResponse> {
    return this.http.get(`/api/v1/product/${encodeURIComponent(id)}`);
  }

  async getByNumber(productNo: string): Promise<ProductResponse | null> {
    return this.http.get(`/api/v1/product/product/${encodeURIComponent(productNo)}`);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async update(params: UpdateProductParams): Promise<null> {
    return this.http.put("/api/v1/product", params);
  }
}
