import type { HttpClient } from "../http";

export class Account {
  constructor(private readonly http: HttpClient) {}

  async transactions(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/allTransaction", params);
  }

  /** Does not work yet: the server answers as if "search" were an id. Use `transactions.search`. */
  async searchTransactions(params: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/transaction/search", params);
  }

  async getTransaction(id: string): Promise<unknown> {
    return this.http.get(`/api/v1/account/transaction/${encodeURIComponent(id)}`);
  }

  async reconciliation(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/reconciliation", params);
  }

  /** Does not work yet: the server answers as if "search" were a reference. Use `getReconciliation`. */
  async searchReconciliation(params: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/reconciliation/search", params);
  }

  async getReconciliation(reference: string): Promise<unknown> {
    return this.http.get(`/api/v1/account/reconciliation/${encodeURIComponent(reference)}`);
  }

  async financialPosition(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/financialPosition", params);
  }

  async incomeStatement(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/incomeStatement", params);
  }

  async generalLedger(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/generalLedger", params);
  }

  async trialBalance(params?: Record<string, unknown>): Promise<unknown> {
    return this.http.get("/api/v1/account/trialBalance", params);
  }
}
