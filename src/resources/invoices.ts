import { withSkip } from "../filters";
import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateInvoiceParams,
  RecordPaymentParams,
  ApproveDraftParams,
  InvoiceResponse,
  NextInvoiceNo,
} from "../types/invoices";

export class Invoices {
  constructor(private readonly http: HttpClient) {}

  async create(params: CreateInvoiceParams): Promise<InvoiceResponse> {
    return this.http.post("/api/v1/invoice", params);
  }

  async list(params?: Record<string, unknown>): Promise<PaginatedResponse<InvoiceResponse>> {
    return this.http.get("/api/v1/invoice", withSkip(params));
  }

  async get(id: string): Promise<InvoiceResponse> {
    return this.http.get(`/api/v1/invoice/${encodeURIComponent(id)}`);
  }

  async getByNumber(invoiceNo: string): Promise<InvoiceResponse | null> {
    return this.http.get(`/api/v1/invoice/invoice/${encodeURIComponent(invoiceNo)}`);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async update(id: string, params: Partial<CreateInvoiceParams>): Promise<InvoiceResponse> {
    return this.http.put(`/api/v1/invoice/${encodeURIComponent(id)}`, params);
  }

  async recordPayment(params: RecordPaymentParams): Promise<unknown> {
    return this.http.post("/api/v1/invoice/record-payment", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async approveDraft(params: ApproveDraftParams): Promise<unknown> {
    return this.http.post("/api/v1/invoice/approve-draft", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async nextInvoiceNo(): Promise<NextInvoiceNo> {
    return this.http.get("/api/v1/invoice/next-invoice-no");
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async dashboard(): Promise<unknown> {
    return this.http.get("/api/v1/invoice/dashboard");
  }
}
