import type { HttpClient } from "../http";
import type { ApiResponse } from "../types/common";
import type {
  CreateCustomerParams,
  CustomerResponse,
  CustomerSearchParams,
} from "../types/customers";

export class Customers {
  constructor(private readonly http: HttpClient) {}

  async create(params: CreateCustomerParams): Promise<ApiResponse<CustomerResponse>> {
    return this.http.post("/api/v1/customer", params);
  }

  async list(params?: CustomerSearchParams): Promise<ApiResponse<CustomerResponse[]>> {
    return this.http.get("/api/v1/customer", params as Record<string, unknown>);
  }

  async get(id: string): Promise<ApiResponse<CustomerResponse>> {
    return this.http.get(`/api/v1/customer/${encodeURIComponent(id)}`);
  }

  async getByNumber(customerNo: string): Promise<ApiResponse<CustomerResponse>> {
    return this.http.get(`/api/v1/customer/number/${encodeURIComponent(customerNo)}`);
  }

  async getByPhone(phoneNumber: string): Promise<ApiResponse<CustomerResponse>> {
    return this.http.get(`/api/v1/customer/phoneNumber/${encodeURIComponent(phoneNumber)}`);
  }

  async search(params: CustomerSearchParams): Promise<ApiResponse<CustomerResponse[]>> {
    return this.http.get("/api/v1/customer/search", params as Record<string, unknown>);
  }

  async verify(phoneNumber: string): Promise<ApiResponse<CustomerResponse>> {
    return this.http.post("/api/v1/customer/verify", { phoneNumber });
  }
}
