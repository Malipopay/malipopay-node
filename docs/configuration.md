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
| `timeout`       | `number`                     | 30000 for reads, 65000 for the rest | How long to wait for an answer, in milliseconds |
| `retries`       | `number`                     | `2`            | How often a read is repeated. Payments are always sent once |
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

How long to wait for an answer, in milliseconds. Leave it out, and the SDK waits:

- **30 seconds for a read**, such as `list`, `get`, `search` and `verify`.
- **65 seconds for everything that is sent once**: a payment, a payout, a link, an invoice, an SMS. Our server itself gives up after 60 seconds and says so with a `504`. At 65 you still get that answer.

A value you set applies to every call. Do not go under 65000 on the client you use for payments:

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
  timeout: 90000, // 90 seconds, for reads too
});
```

**A timeout or a `504` on a payment means "not known".** It does not cancel the payment, and the customer may still get the prompt and pay. Read the payment by its reference, and never send it again: see [Error handling](./error-handling.md#when-a-payment-call-gets-no-clear-answer).

An answer in time only confirms that the prompt was sent, not that the customer paid.

## retries

How often a read is repeated by itself. The default is 2, and `0` repeats nothing. Reads are `list`, `get`, `search` and `verify`.

**This never applies to payments.** A payment, a payout, a link, `payments.retry`, an invoice, an SMS and every other call that creates, sends or changes something is sent once, whatever you set.

A repeat happens after a `429`, a `5xx` or a timeout, and waits 1s, 2s, 4s and so on, up to 10s. Other errors (`401`, `403`, `404`, `422`) are never repeated.

Do not repeat payment calls in your own code either. When an answer is lost, the payment may already exist. Each repeat can make another payment and put another prompt on your customer's phone. Your `reference` does not prevent this. What to do instead is in [Error handling](./error-handling.md#when-a-payment-call-gets-no-clear-answer).

To repeat reads more often:

```typescript
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, { retries: 4 });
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
- [Payments](./payments.md) -- collect money and share payment links
- [Webhooks](./webhooks.md) -- receive real-time payment notifications
- [Error Handling](./error-handling.md) -- handle API errors
