import type { MaliPoPayConfig } from "./types/common";
import { HttpClient } from "./http";
import { Payments } from "./resources/payments";
import { Customers } from "./resources/customers";
import { Invoices } from "./resources/invoices";
import { Products } from "./resources/products";
import { Transactions } from "./resources/transactions";
import { Account } from "./resources/account";
import { Sms } from "./resources/sms";
import { References } from "./resources/references";
import { Webhooks } from "./webhooks/index";

const BASE_URLS = {
  production: "https://core-prod.malipopay.co.tz",
  uat: "https://core-uat.malipopay.co.tz",
} as const;

const DEFAULT_TIMEOUT = 30_000;
const DEFAULT_RETRIES = 2;

export class MaliPoPay {
  public readonly payments: Payments;
  public readonly customers: Customers;
  public readonly invoices: Invoices;
  public readonly products: Products;
  public readonly transactions: Transactions;
  public readonly account: Account;
  public readonly sms: Sms;
  public readonly references: References;
  public readonly webhooks: Webhooks;

  private readonly http: HttpClient;

  constructor(apiKey: string, options?: Omit<MaliPoPayConfig, "apiKey">) {
    if (!apiKey) {
      throw new Error(
        "MaliPoPay API key is required. Get yours at https://app.malipopay.co.tz"
      );
    }

    const environment = options?.environment ?? "production";
    const baseUrl = options?.baseUrl ?? BASE_URLS[environment];

    this.http = new HttpClient({
      baseUrl,
      apiKey,
      timeout: options?.timeout ?? DEFAULT_TIMEOUT,
      retries: options?.retries ?? DEFAULT_RETRIES,
    });

    this.payments = new Payments(this.http);
    this.customers = new Customers(this.http);
    this.invoices = new Invoices(this.http);
    this.products = new Products(this.http);
    this.transactions = new Transactions(this.http);
    this.account = new Account(this.http);
    this.sms = new Sms(this.http);
    this.references = new References(this.http);
    this.webhooks = new Webhooks(options?.webhookSecret);
  }
}
