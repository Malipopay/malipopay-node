export type TransactionType = "Credit" | "Debit";
export type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface TransactionResponse {
  _id: string;
  reference: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  description?: string;
  account: string;
  currency: string;
  project: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionSearchResult {
  transactions: TransactionResponse[];
  pagination: {
    currentPage: number;
    prevPage: number | null;
    nextPage: number | null;
    totalDocs: number;
    totalPages: number;
  };
}

export interface TransactionSearchParams {
  query?: string;
  type?: TransactionType;
  status?: TransactionStatus;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}
