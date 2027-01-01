# Malipopay Node.js SDK

Official Node.js SDK for the [Malipopay](https://malipopay.co.tz) payment platform. Accept payments via Mobile Money (M-Pesa, Airtel Money, Mixx/YAS, Halopesa, T-Pesa), Bank Transfer (CRDB, NMB), USSD, and Card (Visa, Mastercard) in Tanzania.

## Installation

```bash
npm install malipopay
```

## Quick Start

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay("your-api-key");

// Collect payment via mobile money
const payment = await client.payments.collect({
  description: "Order #1234",
  amount: 10000,
  phoneNumber: "255712345678",
});

console.log(payment.reference); // "PAY-abc123"
```

## Configuration

```typescript
const client = new Malipopay("your-api-key", {
  environment: "uat",        // "production" (default) or "uat"
  timeout: 65000,            // For every call, in ms. Default: 30000 for reads, 65000 for payments
  webhookSecret: "whsec_...", // For webhook signature verification
});
```

Reads (lists, searches, status checks) are repeated twice by themselves after a 429, a 5xx or a timeout, and a payment is always sent once, whatever you set. `retries` changes the number for reads only. See [Configuration](docs/configuration.md#retries).

## Usage

### Payments

```typescript
// Collect payment
const payment = await client.payments.collect({
  description: "Order #1234",
  amount: 10000,
  phoneNumber: "255712345678",
});

// Disburse funds
const payout = await client.payments.disburse({
  description: "Salary payment",
  amount: 50000,
  phoneNumber: "255712345678",
});

// Verify payment status
const status = await client.payments.verify("PAY-abc123");

// Search payments
const results = await client.payments.search({
  status: "SUCCESSFUL",
  dateFrom: "2026-01-01",
  dateTo: "2026-03-31", // included
});

// Create payment link
const link = await client.payments.createLink({
  amount: 25000,
  phoneNumber: "255712345678",
});
```

### Customers

```typescript
// Create customer
const customer = await client.customers.create({
  phoneNumber: "255712345678",
  firstname: "John",
  lastname: "Doe",
  email: "john@example.com",
});

// Search customers
const customers = await client.customers.search({ query: "John" });

// Verify customer
const verified = await client.customers.verify("255712345678");
```

### Invoices

```typescript
// Create invoice
const invoice = await client.invoices.create({
  customer: "customer-id",
  items: [
    { description: "Web Development", quantity: 1, unitPrice: 500000 },
  ],
  dueDate: "2026-05-01",
  currency: "TZS",
  taxRate: 18,
});

// Record payment against invoice
await client.invoices.recordPayment({
  invoiceId: "invoice-id",
  amount: 500000,
  reference: "PAY-abc123",
});
```

### Products

```typescript
const product = await client.products.create({
  name: "Monthly Subscription",
  price: 25000,
  currency: "TZS",
  category: "subscription",
});
```

### Transactions

```typescript
const transactions = await client.transactions.list();
const tx = await client.transactions.get("tx-id");
const found = await client.transactions.search({ query: "ML00001" }); // text only
const march = await client.transactions.paginate({ dateFrom: "2026-03-01", dateTo: "2026-03-31" });
```

### Account

```typescript
const balance = await client.account.transactions();
const reconciliation = await client.account.reconciliation();
```

The account calls take no filters: they return the whole report. `account.searchTransactions` and `account.searchReconciliation` do not work yet. Use `transactions.search` and `account.getReconciliation(reference)` instead.

### SMS

```typescript
// Send single SMS
await client.sms.send({
  sender: "MALIPOPAY",
  phoneNumber: "255712345678",
  message: "Your payment was received!",
});

// Send bulk SMS
await client.sms.sendBulk({
  sender: "MALIPOPAY",
  phoneNumber: ["255712345678", "255713456789"],
  message: "Special offer!",
});
```

### Reference Data

```typescript
const banks = await client.references.banks();
const currencies = await client.references.currencies();
const countries = await client.references.countries();
```

## Webhook Handling

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay("your-api-key", {
  webhookSecret: "whsec_your_secret",
});

// Verify and parse webhook
const event = client.webhooks.constructEvent(
  rawBody,                              // request body as string or Buffer
  req.headers["x-malipopay-signature"] as string, // signature header
);

switch (event.event) {
  case "payment.confirmed": {
    // Also comes for a part payment. orderTotal is yours: what the order costs in your own records.
    const total = await orderTotal(event.customerReference);
    const paid = event.status === "SUCCESSFUL" || event.status === "PAID";
    if (paid && total !== undefined && event.amount >= total) {
      console.log("Paid in full:", event.reference, event.amount);
    } else {
      console.log("Not paid in full:", event.reference, event.amount, event.status);
    }
    break;
  }
  case "payment.failed":
    console.log("Not paid:", event.reference, event.message);
    break;
}
```

### Express Middleware

```typescript
import express from "express";
import { webhookMiddleware } from "malipopay";

const app = express();

app.post(
  "/webhooks",
  webhookMiddleware({ secret: "whsec_your_secret" }),
  (req, res) => {
    const event = req.malipopayEvent!;
    console.log("Event:", event.event, event.reference);
    res.json({ received: true });
  }
);
```

## Error Handling

```typescript
import { Malipopay, AuthenticationError, ValidationError } from "malipopay";

try {
  await client.payments.collect({ ... });
} catch (err) {
  if (err instanceof AuthenticationError) {
    console.error("Invalid API key");
  } else if (err instanceof ValidationError) {
    console.error("Validation failed:", err.message, err.fields);
  }
}
```

After a `ConnectionError` or a 5xx on a payment call, the payment may exist. Check its status by reference before you send it again: see [Error handling](docs/error-handling.md#when-a-payment-call-gets-no-clear-answer).

Error types: `AuthenticationError` (401), `PermissionError` (403), `NotFoundError` (404), `ValidationError` (422), `RateLimitError` (429), `ApiError` (5xx), `ConnectionError` (network).

## Requirements

- Node.js 18+
- Malipopay API key ([get one here](https://app.malipopay.co.tz))

## License

MIT


---

## See Also

| SDK | Install |
|-----|---------|
| [Node.js](https://github.com/Malipopay/malipopay-node) | `npm install malipopay` |
| [Python](https://github.com/Malipopay/malipopay-python) | `pip install malipopay` |
| [PHP](https://github.com/Malipopay/malipopay-php) | `composer require malipopay/malipopay-php` |
| [Java](https://github.com/Malipopay/malipopay-java) | Maven / Gradle |
| [.NET](https://github.com/Malipopay/malipopay-dotnet) | `dotnet add package Malipopay` |
| [Ruby](https://github.com/Malipopay/malipopay-ruby) | `gem install malipopay` |

[API Reference](https://developers.malipopay.co.tz) | [OpenAPI Spec](https://github.com/Malipopay/malipopay-openapi) | [Test Scenarios](https://github.com/Malipopay/malipopay-sdk-tests)

