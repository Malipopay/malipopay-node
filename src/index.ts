export { MaliPoPay } from "./client";
export { Webhooks } from "./webhooks/index";
export { webhookMiddleware } from "./webhooks/middleware";

// Errors
export {
  MaliPoPayError,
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
  MaliPoPayConfig,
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
  CreateInvoiceParams,
  RecordPaymentParams,
  ApproveDraftParams,
  InvoiceResponse,
} from "./types/invoices";

export type {
  CreateProductParams,
  ProductResponse,
} from "./types/products";

export type {
  TransactionType,
  TransactionStatus,
  TransactionResponse,
  TransactionSearchParams,
} from "./types/transactions";

export type {
  SendSmsParams,
  SendBulkSmsParams,
  ScheduleSmsParams,
  SmsResponse,
} from "./types/sms";

export type { WebhookEvent, WebhookEventType } from "./webhooks/index";
export type { WebhookMiddlewareOptions } from "./webhooks/middleware";
export type { BankItem, CurrencyItem, CountryItem } from "./resources/references";
