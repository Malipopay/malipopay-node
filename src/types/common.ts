export interface MalipopayConfig {
  apiKey: string;
  environment?: "production" | "uat";
  baseUrl?: string;
  /**
   * Milliseconds to wait for an answer. Default: 30000 for a read, and 65000
   * for a payment and every other call that creates, sends or changes something.
   * A value you set here applies to both.
   */
  timeout?: number;
  /**
   * How often a read is repeated after a 429, a 5xx or a timeout. Default 2.
   * For reads only: a payment, and every other call that creates, sends or
   * changes something, is sent once whatever you set here.
   */
  retries?: number;
  webhookSecret?: string;
}

/** What the server sends. The SDK hands you its `data`, so no call returns this. */
export interface ApiResponse<T = unknown> {
  success: boolean;
  code: number;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: boolean;
  code: number;
  message: string;
  details?: string;
}

export interface PaginatedResponse<T = unknown> {
  docs: T[];
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface SearchParams extends PaginationParams {
  query?: string;
  from?: string;
  to?: string;
}
