import type { HttpClient } from "../http";
import type { ApiResponse } from "../types/common";

export interface BankItem {
  name: string;
  country?: string;
  contact?: Record<string, unknown>;
  address?: Record<string, unknown>;
}

export interface CurrencyItem {
  code: string;
  name: string;
  symbol: string;
}

export interface CountryItem {
  code: string;
  name: string;
  dialCode: string;
}

export class References {
  constructor(private readonly http: HttpClient) {}

  async banks(): Promise<ApiResponse<BankItem[]>> {
    return this.http.get("/api/v1/standard/banks");
  }

  async institutions(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/standard/institutions");
  }

  async currencies(): Promise<ApiResponse<CurrencyItem[]>> {
    return this.http.get("/api/v1/standard/currency");
  }

  async countries(): Promise<ApiResponse<CountryItem[]>> {
    return this.http.get("/api/v1/standard/countries");
  }

  async businessTypes(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/standard/businessType");
  }

  async organizationalTypes(): Promise<ApiResponse<unknown>> {
    return this.http.get("/api/v1/standard/organizationalType");
  }
}
