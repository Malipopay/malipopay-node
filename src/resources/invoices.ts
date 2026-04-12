import type { HttpClient } from "../http";
import type { ApiResponse } from "../types/common";
import type {
  CreateInvoiceParams,
  RecordPaymentParams,
  ApproveDraftParams,
  InvoiceResponse,
} from "../types/invoices";

export class Invoices {
  constructor(private readonly http: HttpClient) {}

  async create(params: CreateInvoiceParams): Promise<ApiResponse<InvoiceResponse>> {
    return this.http.post("/api/v1/invoice", params);
  }

  async list(params?: Record<string, unknown>): Promise<ApiResponse<InvoiceResponse[]>> {
    return this.http.get("/api/v1/invoice", params);
  }

  async get(id: string): Promise<ApiResponse<InvoiceResponse>> {
    return this.http.get(`/api/v1/invoice/${encodeURIComponent(id)}`);
  }

  async getByNumber(invoiceNo: string): Promise<ApiResponse<InvoiceResponse>> {
    return this.http.get(`/api/v1/invoice/invoice/${encodeURIComponent(invoiceNo)}`);
  }

  async update(id: string, params: Partial<CreateInvoiceParams>): Promise<ApiResponse<InvoiceResponse>> {
    return this.http.put(`/api/v1/invoice/${encodeURIComponent(id)}`, params);
  }

  async recordPayment(params: RecordPaymentParams): Promise<ApiResponse<unknown>> {
    return this.http.post("/api/v1/invoice/record-payment", params);
  }

  async approveDraft(params: ApproveDraftParams): Promise<ApiResponse<unknown>> {
    return this.http.post("/api/v1/invoice/approve-draft", params);
  }

  async nextInvoiceNo(): Promise<ApiResponse<string>> {
    return this.http.get("/api/v1/invoice/next-invoice-no");
  }

  async dashboard(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/invoice/dashboard");
  }
}
