import { withDates, withSkip } from "../filters";
import type { HttpClient } from "../http";
import type { PaginatedResponse } from "../types/common";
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

  /** The server needs the exact payment method in `paymentMethodDetails.type`. To collect from a phone, use `collect`. */
  async initiate(params: InitiatePaymentParams): Promise<PaymentResponse> {
    return this.http.post("/api/v1/payment", params);
  }

  async collect(params: CollectionParams): Promise<PaymentResponse> {
    return this.http.post("/api/v1/payment/collection", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async disburse(params: DisbursementParams): Promise<PaymentResponse> {
    return this.http.post("/api/v1/payment/disbursement", params);
  }

  async payNow(params: PayNowParams): Promise<PaymentResponse> {
    return this.http.post("/api/v1/payment/now", params);
  }

  async verify(reference: string): Promise<PaymentResponse> {
    return this.http.get(`/api/v1/payment/verify/${encodeURIComponent(reference)}`);
  }

  /** null when no payment has this reference. */
  async get(reference: string): Promise<PaymentResponse | null> {
    return this.http.get(`/api/v1/payment/reference/${encodeURIComponent(reference)}`);
  }

  async list(params?: PaymentSearchParams): Promise<PaginatedResponse<PaymentResponse>> {
    return this.http.get("/api/v1/payment", withSkip(withDates(params)));
  }

  async search(params: PaymentSearchParams): Promise<PaginatedResponse<PaymentResponse>> {
    return this.http.get("/api/v1/payment/search", withSkip(withDates(params)));
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async approve(params: ApprovePaymentParams): Promise<unknown> {
    return this.http.post("/api/v1/payment/approve", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async confirmApproval(params: ApprovePaymentParams): Promise<unknown> {
    return this.http.post("/api/v1/payment/approve/confirm", params);
  }

  /** A sentence that says what was sent, or the payment itself when it is already paid. */
  async retry(reference: string): Promise<string | PaymentResponse> {
    return this.http.get(`/api/v1/payment/retry/${encodeURIComponent(reference)}`);
  }

  async createLink(params: CreatePaymentLinkParams): Promise<PaymentResponse> {
    return this.http.post("/api/v1/payment/link", params);
  }

  async createLinkV2(params: CreatePaymentLinkParams): Promise<PaymentResponse> {
    return this.http.put("/api/v1/payment", params);
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async dashboard(): Promise<unknown> {
    return this.http.get("/api/v1/payment/dashboard");
  }

  /** Needs a dashboard sign-in, not open to API keys yet. */
  async report(params: PaymentReportParams): Promise<unknown> {
    return this.http.post("/api/v1/payment/report", params);
  }
}
