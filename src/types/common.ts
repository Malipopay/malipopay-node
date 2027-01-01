export interface MalipopayConfig {
  apiKey: string;
  environment?: "production" | "uat";
  baseUrl?: string;
  /** Milliseconds to wait for an answer. Default 30000. */
  timeout?: number;
  /**
   * Automatic repeats after a 429, a 5xx or a timeout.
   * Left out: reads are repeated twice, and every call that creates, sends or
   * changes something is sent once.
   * Set: applies to every call, payments included, so a payment whose first
   * answer was lost can be made again. Use 0 to repeat nothing.
   */
  retries?: number;
  webhookSecret?: string;
}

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
