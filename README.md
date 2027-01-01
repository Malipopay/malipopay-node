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
// Collect from a phone
const payment = await client.payments.collect({
  description: "Order #1234",
  amount: 10000,
  phoneNumber: "255712345678",
  reference: "ORDER-1234",  // your own, so you can find the payment again
});

// What is the payment's status?
const status = await client.payments.verify("ML00001");

// Find it by your own reference
const found = await client.payments.search({ customerReference: "ORDER-1234" });

// A page where the customer pays
const link = await client.payments.createLink({ amount: 25000, phoneNumber: "255712345678" });
```

Amounts are whole shillings. Every field is in the [payments guide](docs/payments.md).

### Customers

```typescript
// The name the network has for a number
const customer = await client.customers.verify("255712345678");

// A customer you have
const known = await client.customers.getByPhone("255712345678");
```

A customer is saved by itself when you collect from a number or make an invoice for one.

### Invoices

```typescript
const invoice = await client.invoices.create({
  type: "INVOICE",
  customer: {
    firstname: "John",
    lastname: "Doe",
    phoneNumber: "255712345678",
  },
  items: [
    { name: "Web development", description: "Web development", quantity: 1, unit_price: 500000, tax_code: 1 },
  ],
  due_date: "2027-05-01",
});

// Cash, or a transfer that did not come through Malipopay
await client.invoices.recordPayment({
  invoice_no: "INV-0042",
  amount: 500000,
  channel: "CASH",
});
```

Every field is in the [invoice guide](docs/invoices.md).

### Products and tariffs

```typescript
const products = await client.products.list();
const product = await client.products.get("64a1b2c3d4e5f6a7b8c9d0e1");

// What a payment of this size costs
const tariffs = await client.transactions.tariffs({
  amount: 50000,
  provider: "Vodacom",
  category: "C2B",
  network: "on",
});
```

### Account

```typescript
const reconciliation = await client.account.reconciliation();
const one = await client.account.getReconciliation("ML00001");
```

These calls take no filters: they return the whole report. `account.searchReconciliation` does not work yet: use `account.getReconciliation(reference)`.

### Calls that need a dashboard sign-in

These calls are in the SDK, but the server answers an API key with an error. They need a dashboard sign-in and are not open to API keys yet. Use the [dashboard](https://pay.malipopay.co.tz) for now.

| Call | What it does |
| --- | --- |
| `payments.disburse` | Send money out |
| `payments.approve` | Approve a payout |
| `payments.confirmApproval` | Confirm an approval with its code |
| `payments.dashboard` | Totals for the dashboard |
| `payments.report` | The payment report |
| `customers.create` | Add a customer |
| `customers.list` | List your customers |
| `customers.search` | Search your customers |
| `invoices.update` | Change an invoice |
| `invoices.approveDraft` | Turn a draft into an invoice |
| `invoices.nextInvoiceNo` | The next invoice number |
| `invoices.dashboard` | Invoice totals |
| `products.create` | Add a product |
| `products.update` | Change a product |
| `transactions.list` | List transactions |
| `transactions.get` | One transaction |
| `transactions.search` | Search transactions |
| `transactions.paginate` | Transactions of a period |
| `account.transactions` | Account transactions |
| `account.searchTransactions` | Search account transactions |
| `account.getTransaction` | One account transaction |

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

