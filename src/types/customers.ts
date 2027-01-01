export interface CreateCustomerParams {
  phoneNumber: string;
  firstname: string;
  lastname: string;
  email?: string;
  type?: "INDIVIDUAL" | "BUSINESS";
  address?: Record<string, unknown>;
}

export interface CustomerResponse {
  _id: string;
  phoneNumber: string;
  firstname: string;
  lastname: string;
  email?: string;
  type?: string;
  project: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSearchParams {
  /** For `search`. A list does not read it. */
  query?: string;
  phoneNumber?: string;
  email?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}
