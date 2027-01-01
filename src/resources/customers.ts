import { withDates, withSkip } from "../filters";
import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateCustomerParams,
  CustomerResponse,
  CustomerSearchParams,
} from "../types/customers";

export class Customers {
  constructor(private readonly http: HttpClient) {}

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async create(params: CreateCustomerParams): Promise<CustomerResponse> {
    return this.http.post("/api/v1/customer", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async list(params?: CustomerSearchParams): Promise<PaginatedResponse<CustomerResponse>> {
    return this.http.get("/api/v1/customer", withSkip(withDates(params)));
  }

  async get(id: string): Promise<CustomerResponse> {
    return this.http.get(`/api/v1/customer/${encodeURIComponent(id)}`);
  }

  async getByNumber(customerNo: string): Promise<CustomerResponse | null> {
    return this.http.get(`/api/v1/customer/number/${encodeURIComponent(customerNo)}`);
  }

  async getByPhone(phoneNumber: string): Promise<CustomerResponse | null> {
    return this.http.get(`/api/v1/customer/phoneNumber/${encodeURIComponent(phoneNumber)}`);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async search(params: CustomerSearchParams): Promise<PaginatedResponse<CustomerResponse>> {
    return this.http.get("/api/v1/customer/search", withSkip(withDates(params)));
  }

  async verify(phoneNumber: string): Promise<CustomerResponse> {
    return this.http.post("/api/v1/customer/verify", { phoneNumber });
  }
}
