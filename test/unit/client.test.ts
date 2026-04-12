import { describe, it, expect } from "vitest";
import { MaliPoPay } from "../../src/client";

describe("MaliPoPay Client", () => {
  it("should throw if no API key is provided", () => {
    expect(() => new MaliPoPay("")).toThrow("API key is required");
  });

  it("should create a client with default production environment", () => {
    const client = new MaliPoPay("test-key");
    expect(client).toBeDefined();
    expect(client.payments).toBeDefined();
    expect(client.customers).toBeDefined();
    expect(client.invoices).toBeDefined();
    expect(client.products).toBeDefined();
    expect(client.transactions).toBeDefined();
    expect(client.account).toBeDefined();
    expect(client.sms).toBeDefined();
    expect(client.references).toBeDefined();
    expect(client.webhooks).toBeDefined();
  });

  it("should accept UAT environment", () => {
    const client = new MaliPoPay("test-key", { environment: "uat" });
    expect(client).toBeDefined();
  });

  it("should accept custom base URL", () => {
    const client = new MaliPoPay("test-key", {
      baseUrl: "http://localhost:3000",
    });
    expect(client).toBeDefined();
  });

  it("should accept timeout and retries options", () => {
    const client = new MaliPoPay("test-key", {
      timeout: 5000,
      retries: 0,
    });
    expect(client).toBeDefined();
  });
});
