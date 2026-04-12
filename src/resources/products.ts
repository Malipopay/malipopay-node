import type { HttpClient } from "../http";
import type { ApiResponse } from "../types/common";
import type { CreateProductParams, ProductResponse } from "../types/products";

export class Products {
  constructor(private readonly http: HttpClient) {}

  async create(params: CreateProductParams): Promise<ApiResponse<ProductResponse>> {
    return this.http.post("/api/v1/product", params);
  }

  async list(params?: Record<string, unknown>): Promise<ApiResponse<ProductResponse[]>> {
    return this.http.get("/api/v1/product", params);
  }

  async get(id: string): Promise<ApiResponse<ProductResponse>> {
    return this.http.get(`/api/v1/product/${encodeURIComponent(id)}`);
  }

  async getByNumber(productNo: string): Promise<ApiResponse<ProductResponse>> {
    return this.http.get(`/api/v1/product/product/${encodeURIComponent(productNo)}`);
  }

  async update(params: CreateProductParams): Promise<ApiResponse<ProductResponse>> {
    return this.http.put("/api/v1/product", params);
  }
}
