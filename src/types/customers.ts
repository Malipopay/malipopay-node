export interface CreateCustomerParams {
  phoneNumber: string;
  firstname: string;
  lastname: string;
  email?: string;
  business_name?: string;
  billingAddress?: {
    address_1?: string;
    address_2?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

export interface CustomerResponse {
  _id: string;
  phoneNumber: string;
  firstname: string;
  lastname: string;
  email?: string;
  business_name?: string;
  customer_no: string;
  /** The mobile network. */
  mno?: string;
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
