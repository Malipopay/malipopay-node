# Getting Started with Malipopay Node.js SDK

## Prerequisites

- **Node.js 18+** (the SDK uses the built-in `fetch` API and `node:crypto`)
- A Malipopay account at [app.malipopay.co.tz](https://app.malipopay.co.tz)
- An API key (see below)

## Installation

```bash
npm install malipopay
```

Or with Yarn:

```bash
yarn add malipopay
```

## Getting Your API Key

1. **Sign up** at [app.malipopay.co.tz](https://app.malipopay.co.tz) and verify your email.
2. **Create a project** from the dashboard. Each project represents a business or application.
3. Navigate to **Settings > API Keys** in the sidebar.
4. Click **Generate New Key**. Copy the key immediately -- it will not be shown again.
5. Store the key in an environment variable (never commit it to source control):

```bash
# .env
MALIPOPAY_API_KEY=mpk_live_xxxxxxxxxxxxxxxxxxxx
```

> **Tip:** Generate a separate key for each environment (development, staging, production). You can revoke any key from the same Settings page.

## Your First Payment in 5 Lines

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const payment = await client.payments.collect({
  description: "Order #1234",
  amount: 15000,
  phoneNumber: "255712345678",
});

console.log(payment); // { reference: "MPP-...", status: "PENDING", ... }
```

This sends a USSD push to the customer's phone. They confirm the payment on their handset, and Malipopay notifies you via webhook once it completes.

## Choosing an Environment

Malipopay provides two environments:

| Environment  | Base URL                              | Use for                        |
| ------------ | ------------------------------------- | ------------------------------ |
| `production` | `https://core-prod.malipopay.co.tz`  | Live transactions, real money  |
| `uat`        | `https://core-uat.malipopay.co.tz`   | Testing, sandbox transactions  |

By default the SDK connects to **production**. Switch to UAT for development and testing:

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: "uat",
});
```

UAT uses the same API surface but does not move real money. Use it freely during development -- no charges apply.

## TypeScript vs JavaScript

The SDK is written in TypeScript and ships with full type declarations. You get autocompletion and type checking out of the box.

**TypeScript (ESM):**

```typescript
import { Malipopay, CollectionParams, PaymentResponse } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const params: CollectionParams = {
  description: "Subscription renewal",
  amount: 25000,
  phoneNumber: "255754321000",
};

const result: ApiResponse<PaymentResponse> = await client.payments.collect(params);
```

**JavaScript (CommonJS):**

```javascript
const { Malipopay } = require("malipopay");

const client = new Malipopay(process.env.MALIPOPAY_API_KEY);

const result = await client.payments.collect({
  description: "Subscription renewal",
  amount: 25000,
  phoneNumber: "255754321000",
});
```

Both ESM and CommonJS imports are supported. The package exports work with `import` and `require()`.

## Project Structure

The SDK is organized around resource namespaces that mirror the Malipopay API:

```
client.payments    // Collections, disbursements, payment links, verification
client.customers   // Customer management and lookup
client.invoices    // Invoice creation, payment recording, approval
client.products    // Product catalog
client.transactions // Transaction history
client.account     // Account information
client.sms         // SMS messaging
client.references  // Reference data (banks, currencies, countries)
client.webhooks    // Webhook signature verification
```

## Next Steps

- [Payments Guide](./payments.md) -- collect money via mobile money and disburse funds
- [Customers Guide](./customers.md) -- manage your customer records
- [Invoices Guide](./invoices.md) -- create and track invoices
- [Webhooks Guide](./webhooks.md) -- receive real-time payment notifications
- [Error Handling](./error-handling.md) -- handle API errors gracefully
- [SMS Guide](./sms.md) -- send transactional and bulk SMS
- [Configuration](./configuration.md) -- advanced SDK configuration
