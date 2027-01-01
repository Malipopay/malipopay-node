export type PaymentMode = "PAYOUT" | "CHARGE";
export type Currency = "TZS" | "USD" | "NGN";
/**
 * Paid: SUCCESSFUL or PAID. PARTIAL: part of the amount has arrived.
 * Not paid and closed: FAILED, REJECTED, CUSTOMER_REJECTED, CANCELLED, EXPIRED.
 * The others are still open, and can still be paid.
 */
export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "PROCESSED"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "SUCCESSFUL"
  | "PAID"
  | "PARTIAL"
  | "FAILED"
  | "REJECTED"
  | "CUSTOMER_REJECTED"
  | "CANCELLED"
  | "EXPIRED"
  | "SUSPENDED";

export interface PaymentMethodDetails {
  /** The exact method, such as MPESA_TZ_PUSH, AIRTELMONEY_TZ_PUSH or CARD. */
  type: string;
}

export interface PaymentCustomer {
  phoneNumber?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
}

export interface InitiatePaymentParams {
  mode: PaymentMode;
  amount: number;
  reference?: string;
  currency?: Currency;
  paymentMethodDetails: PaymentMethodDetails;
  customer?: PaymentCustomer;
}

export interface CollectionParams {
  reference?: string;
  amountType?: "FULL" | "FIXED" | "FLEXIBLE";
  description: string;
  amount: number;
  phoneNumber: string;
}

export interface DisbursementParams {
  reference?: string;
  description: string;
  amount: number;
  phoneNumber: string;
}

export interface PayNowParams {
  amount: number;
  reference: string;
  env: "PROD" | "TEST";
  /** Who pays. The server needs it. */
  customer: { mno: string; phoneNumber: string };
}

export interface ApprovePaymentParams {
  reference: string;
  approved: boolean;
}

export interface CreatePaymentLinkParams {
  amount: number;
  phoneNumber: string;
  description?: string;
  /** Your own reference. It comes back as `customerReference`. */
  reference?: string;
  amountType?: "FULL" | "FIXED" | "FLEXIBLE";
}

export interface PaymentReportParams {
  from: string;
  to: string;
}

export interface PaymentResponse {
  customer: PaymentCustomer;
  merchantAccountId: string;
  mode: string;
  reference: string;
  amount: number;
  currency: string;
  link?: string;
  status: PaymentStatus;
}

export interface PaymentSearchParams {
  reference?: string;
  /** Your own reference, as you sent it in `reference`. */
  customerReference?: string;
  status?: PaymentStatus;
  mode?: PaymentMode;
  /** The payer's number. */
  phone?: string;
  fullName?: string;
  /** First day, like 2027-01-01. */
  dateFrom?: string;
  /** Last day, included. */
  dateTo?: string;
  /** @deprecated Use `dateFrom`. */
  from?: string;
  /** @deprecated Use `dateTo`. */
  to?: string;
  page?: number;
  limit?: number;
}
