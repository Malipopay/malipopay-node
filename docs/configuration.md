# Configuration

The `Malipopay` constructor accepts an API key and an optional configuration object. This guide covers every option and when to use it.

## Constructor Signature

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(apiKey, options?);
```

## All Options

| Option          | Type                         | Default        | Description                                     |
| --------------- | ---------------------------- | -------------- | ----------------------------------------------- |
| `apiKey`        | `string`                     | *(required)*   | Your Malipopay API key (passed as 1st argument) |
| `environment`   | `"production"` \| `"uat"`    | `"production"` | Which Malipopay environment to connect to       |
| `baseUrl`       | `string`                     | *(auto)*       | Custom base URL (overrides environment)         |
| `timeout`       | `number`                     | `30000`        | Request timeout in milliseconds                 |
| `retries`       | `number`                     | *(see below)*  | Automatic repeats. Leave out: payments are sent once |
| `webhookSecret` | `string`                     | `undefined`    | Secret for webhook signature verification       |

## apiKey (Required)

Your API key authenticates every request to the Malipopay API. The key is sent in the `apiToken` header.

```typescript
const client = new Malipopay("mpk_live_xxxxxxxxxxxxxxxxxxxx");
```

**Best practice:** Never hardcode keys. Use environment variables:

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);
```

Generate keys at [app.malipopay.co.tz](https://app.malipopay.co.tz) under **Settings > API Keys**. Use separate keys for production and UAT.

## environment

Controls which Malipopay server the SDK connects to:

| Value          | Base URL                              | Purpose                        |
| -------------- | ------------------------------------- | ------------------------------ |
| `"production"` | `https://core-prod.malipopay.co.tz`  | Live transactions, real money  |
| `"uat"`        | `https://core-uat.malipopay.co.tz`   | Testing, no real money moves   |

```typescript
// Development / testing
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: "uat",
});

// Production (default -- can be omitted)
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: "production",
});
```

A common pattern is to switch based on `NODE_ENV`:

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: process.env.NODE_ENV === "production" ? "production" : "uat",
});
```

## baseUrl

Override the base URL entirely. This takes precedence over `environment`. Useful if Malipopay provides you with a custom endpoint or you are routing through a proxy.

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  baseUrl: "https://custom-proxy.yourcompany.co.tz",
});
```

In most cases you should use `environment` instead of `baseUrl`.

## timeout

Maximum time in milliseconds to wait for a response from the API. If a request takes longer, it throws a `ConnectionError`.

```typescript
// Increase timeout for slow networks
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  timeout: 60000, // 60 seconds
});
```

The default is 30 seconds. Most collections answer within a few seconds, but some take longer, so 60 to 90 seconds is a good choice for payments. The answer only confirms that the prompt was sent, not that the customer paid. A timeout does not cancel the payment: see [Error handling](./error-handling.md#when-a-payment-call-gets-no-clear-answer).

## retries

Leave this out unless you have a reason to set it.

| `retries` | Reads (`list`, `get`, `search`, `verify`) | Payments, payouts, links, `payments.retry`, invoices, SMS and every other change |
| --------- | -------------------------------------------------- | -------------------------------------------------------------------------------- |
| left out  | repeated up to 2 times                             | sent once                                                                        |
| `0`       | sent once                                          | sent once                                                                        |
| `n`       | repeated up to `n` times                           | repeated up to `n` times                                                         |

A repeat happens after a `429`, a `5xx` or a timeout, and waits 1s, 2s, 4s and so on, up to 10s. Other errors (`401`, `403`, `404`, `422`) are never repeated.

**Do not set `retries` on a client that takes or sends money.** When an answer is lost, the payment may already exist. Each repeat can make another payment and put another prompt on your customer's phone. Your `reference` does not prevent this. What to do instead is in [Error handling](./error-handling.md#when-a-payment-call-gets-no-clear-answer).

If you want more repeats for reads, use a second client for them:

```typescript
const reader = new Malipopay(process.env.MALIPOPAY_API_KEY!, { retries: 4 });
```

Before version 1.2.0 the default of 2 applied to payments too. On an older version, set `retries: 0` on the client you use for payments.

## webhookSecret

The secret used to verify incoming webhook signatures. Without this, `client.webhooks.verify()` and `client.webhooks.constructEvent()` will throw an error unless you pass the secret directly to those methods.

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  webhookSecret: process.env.MALIPOPAY_WEBHOOK_SECRET!,
});

// Now you can verify webhooks without passing the secret each time
const event = client.webhooks.constructEvent(rawBody, signature);
```

Get your webhook secret from [app.malipopay.co.tz](https://app.malipopay.co.tz) under **Settings > Webhooks**.

## Using UAT for Development

UAT (User Acceptance Testing) mirrors the production API but does not move real money. It is the right environment for:

- Building and testing your integration
- Running automated tests in CI/CD
- Training staff on payment flows
- Demonstrating to stakeholders

```typescript
// .env.development
MALIPOPAY_API_KEY=mpk_uat_xxxxxxxxxxxxxxxxxxxx
MALIPOPAY_WEBHOOK_SECRET=whsec_uat_xxxxxxxxxxxxxxxxxxxx
```

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: "uat",
  webhookSecret: process.env.MALIPOPAY_WEBHOOK_SECRET,
});
```

> **Tip:** Use a separate API key for UAT. You can generate UAT keys from the same dashboard.

## TypeScript Configuration

The SDK is written in TypeScript and ships type declarations. For the best experience:

### Strict Mode

Enable `strict` in your `tsconfig.json`. The SDK's types are designed for strict mode:

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler"
  }
}
```

### Importing Types

All request and response types are exported from the package:

```typescript
import type {
  MalipopayConfig,
  ApiResponse,
  PaginatedResponse,
  CollectionParams,
  DisbursementParams,
  PaymentResponse,
  SendSmsParams,
  SendBulkSmsParams,
  ScheduleSmsParams,
} from "malipopay";
```

### Type-Safe Error Handling

Error classes are exported for `instanceof` checks:

```typescript
import {
  MalipopayError,
  AuthenticationError,
  ValidationError,
  RateLimitError,
} from "malipopay";
```

## ESM vs CommonJS

The SDK supports both module systems.

### ESM (Recommended)

```typescript
import { Malipopay } from "malipopay";
```

Works with `"type": "module"` in your `package.json` or `.mts` files.

### CommonJS

```javascript
const { Malipopay } = require("malipopay");
```

Works with `"type": "commonjs"` (the Node.js default) or `.cjs` files.

### Dual Usage

If your project mixes ESM and CJS (e.g., main app is ESM but tests are CJS), both import styles work against the same package -- no configuration needed.

## Full Configuration Example

A production-ready setup with all options:

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  environment: process.env.NODE_ENV === "production" ? "production" : "uat",
  timeout: 90000,
  webhookSecret: process.env.MALIPOPAY_WEBHOOK_SECRET,
});

// Use client throughout your application
export default client;
```

## Next Steps

- [Getting Started](./getting-started.md) -- install the SDK and make your first payment
- [Payments](./payments.md) -- collect and disburse payments
- [Webhooks](./webhooks.md) -- receive real-time payment notifications
- [Error Handling](./error-handling.md) -- handle API errors
