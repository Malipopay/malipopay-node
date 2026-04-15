import type { HttpClient } from "../http";
import type { ApiResponse } from "../types/common";
import type {
  InitiatePaymentParams,
  CollectionParams,
  DisbursementParams,
  PayNowParams,
  ApprovePaymentParams,
  CreatePaymentLinkParams,
  PaymentReportParams,
  PaymentResponse,
  PaymentSearchParams,
} from "../types/payments";

export class Payments {
  constructor(private readonly http: HttpClient) {}

  async initiate(params: InitiatePaymentParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.post("/api/v1/payment", params);
  }

  async collect(params: CollectionParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.post("/api/v1/payment/collection", params);
  }

  async disburse(params: DisbursementParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.post("/api/v1/payment/disbursement", params);
  }

  async payNow(params: PayNowParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.post("/api/v1/payment/now", params);
  }

  async verify(reference: string): Promise<ApiResponse<PaymentResponse>> {
    return this.http.get(`/api/v1/payment/verify/${encodeURIComponent(reference)}`);
  }

  async get(reference: string): Promise<ApiResponse<PaymentResponse>> {
    return this.http.get(`/api/v1/payment/reference/${encodeURIComponent(reference)}`);
  }

  async list(params?: PaymentSearchParams): Promise<ApiResponse<PaymentResponse[]>> {
    return this.http.get("/api/v1/payment", params as Record<string, unknown>);
  }

  async search(params: PaymentSearchParams): Promise<ApiResponse<PaymentResponse[]>> {
    return this.http.get("/api/v1/payment/search", params as Record<string, unknown>);
  }

  async approve(params: ApprovePaymentParams): Promise<ApiResponse<unknown>> {
    return this.http.post("/api/v1/payment/approve", params);
  }

  async confirmApproval(params: ApprovePaymentParams): Promise<ApiResponse<unknown>> {
    return this.http.post("/api/v1/payment/approve/confirm", params);
  }

  async retry(reference: string): Promise<ApiResponse<PaymentResponse>> {
    return this.http.get(`/api/v1/payment/retry/${encodeURIComponent(reference)}`);
  }

  async createLink(params: CreatePaymentLinkParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.post("/api/v1/payment/link", params);
  }

  async createLinkV2(params: CreatePaymentLinkParams): Promise<ApiResponse<PaymentResponse>> {
    return this.http.put("/api/v1/payment", params);
  }

  async dashboard(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/payment/dashboard");
  }

  async report(params: PaymentReportParams): Promise<ApiResponse<unknown>> {
    return this.http.post("/api/v1/payment/report", params);
  }
}
