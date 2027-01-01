export { Malipopay } from "./client";
export { Webhooks } from "./webhooks/index";
export { webhookMiddleware } from "./webhooks/middleware";

// Errors
export {
  MalipopayError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ApiError,
  ConnectionError,
} from "./errors";

// Types
export type {
  MalipopayConfig,
  ApiResponse,
  ApiErrorResponse,
  PaginatedResponse,
  PaginationParams,
  SearchParams,
} from "./types/common";

export type {
  PaymentMode,
  Currency,
  PaymentStatus,
  PaymentMethodDetails,
  PaymentCustomer,
  InitiatePaymentParams,
  CollectionParams,
  DisbursementParams,
  PayNowParams,
  ApprovePaymentParams,
  CreatePaymentLinkParams,
  PaymentReportParams,
  PaymentResponse,
  PaymentSearchParams,
} from "./types/payments";

export type {
  CreateCustomerParams,
  CustomerResponse,
  CustomerSearchParams,
} from "./types/customers";

export type {
  InvoiceStatus,
  InvoiceItem,
  InvoiceCustomer,
  CreateInvoiceParams,
  RecordPaymentParams,
  ApproveDraftParams,
  InvoiceResponse,
  NextInvoiceNo,
} from "./types/invoices";

export type {
  CreateProductParams,
  ProductResponse,
  UpdateProductParams,
} from "./types/products";

export type {
  TransactionType,
  TransactionStatus,
  TransactionResponse,
  TransactionSearchParams,
  TransactionSearchResult,
} from "./types/transactions";

export type {
  SendSmsParams,
  SendBulkSmsParams,
  ScheduleSmsParams,
  SmsResponse,
} from "./types/sms";

export type { WebhookEvent, WebhookEventType, WebhookCustomer } from "./webhooks/index";
export type { WebhookMiddlewareOptions } from "./webhooks/middleware";
export type { BankItem, CurrencyItem, CountryItem } from "./resources/references";

// Backward-compatible aliases (deprecated, remove in v2.0.0)
/** @deprecated Use Malipopay instead */
export { Malipopay as MaliPoPay } from "./client";
/** @deprecated Use MalipopayError instead */
export { MalipopayError as MaliPoPayError } from "./errors";
