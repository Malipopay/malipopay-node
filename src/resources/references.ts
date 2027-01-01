import type { HttpClient } from "../http";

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

  async banks(): Promise<BankItem[]> {
    return this.http.get("/api/v1/standard/banks");
  }

  async institutions(): Promise<unknown> {
    return this.http.get("/api/v1/standard/institutions");
  }

  async currencies(): Promise<CurrencyItem[]> {
    return this.http.get("/api/v1/standard/currency");
  }

  async countries(): Promise<CountryItem[]> {
    return this.http.get("/api/v1/standard/countries");
  }

  async businessTypes(): Promise<unknown> {
    return this.http.get("/api/v1/standard/businessType");
  }

  async organizationalTypes(): Promise<unknown> {
    return this.http.get("/api/v1/standard/organizationalType");
  }
}
