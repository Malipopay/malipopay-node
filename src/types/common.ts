export interface MaliPoPayConfig {
  apiKey: string;
  environment?: "production" | "uat";
  baseUrl?: string;
  timeout?: number;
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
