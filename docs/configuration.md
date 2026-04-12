# Configuration

The `MaliPoPay` constructor accepts an API key and an optional configuration object. This guide covers every option and when to use it.

## Constructor Signature

```typescript
import { MaliPoPay } from "malipopay";

const client = new MaliPoPay(apiKey, options?);
```

## All Options

| Option          | Type                         | Default        | Description                                     |
| --------------- | ---------------------------- | -------------- | ----------------------------------------------- |
| `apiKey`        | `string`                     | *(required)*   | Your MaliPoPay API key (passed as 1st argument) |
| `environment`   | `"production"` \| `"uat"`    | `"production"` | Which MaliPoPay environment to connect to       |
| `baseUrl`       | `string`                     | *(auto)*       | Custom base URL (overrides environment)         |
| `timeout`       | `number`                     | `30000`        | Request timeout in milliseconds                 |
| `retries`       | `number`                     | `2`            | Number of automatic retries on 429/5xx errors   |
| `webhookSecret` | `string`                     | `undefined`    | Secret for webhook signature verification       |

## apiKey (Required)

Your API key authenticates every request to the MaliPoPay API. The key is sent in the `apiToken` header.

```typescript
const client = new MaliPoPay("mpk_live_xxxxxxxxxxxxxxxxxxxx");
```

**Best practice:** Never hardcode keys. Use environment variables:

```typescript
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!);
```

Generate keys at [app.malipopay.co.tz](https://app.malipopay.co.tz) under **Settings > API Keys**. Use separate keys for production and UAT.

## environment

Controls which MaliPoPay server the SDK connects to:

| Value          | Base URL                              | Purpose                        |
| -------------- | ------------------------------------- | ------------------------------ |
| `"production"` | `https://core-prod.malipopay.co.tz`  | Live transactions, real money  |
| `"uat"`        | `https://core-uat.malipopay.co.tz`   | Testing, no real money moves   |

```typescript
// Development / testing
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  environment: "uat",
});

// Production (default -- can be omitted)
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  environment: "production",
});
```

A common pattern is to switch based on `NODE_ENV`:

```typescript
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  environment: process.env.NODE_ENV === "production" ? "production" : "uat",
});
```

## baseUrl

Override the base URL entirely. This takes precedence over `environment`. Useful if MaliPoPay provides you with a custom endpoint or you are routing through a proxy.

```typescript
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  baseUrl: "https://custom-proxy.yourcompany.co.tz",
});
```

In most cases you should use `environment` instead of `baseUrl`.

## timeout

Maximum time in milliseconds to wait for a response from the API. If a request takes longer, it throws a `ConnectionError`.

```typescript
// Increase timeout for slow networks
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  timeout: 60000, // 60 seconds
});
```

The default of 30 seconds works well for most connections. Increase it if you are on a slow or unreliable network. Mobile money USSD push requests typically return within 2-5 seconds (the response only confirms the push was sent, not that the customer paid).

## retries

Number of automatic retries when a request fails with a `429` (rate limit) or `5xx` (server error) status. The SDK uses exponential backoff between retries (1s, 2s, 4s, etc., capped at 10s).

```typescript
// Disable automatic retries
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  retries: 0,
});

// More retries for critical payment flows
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  retries: 4,
});
```

Retries only apply to `429` and `5xx` errors. Client errors (`401`, `403`, `404`, `422`) are never retried because the same request would produce the same error.

## webhookSecret

The secret used to verify incoming webhook signatures. Without this, `client.webhooks.verify()` and `client.webhooks.constructEvent()` will throw an error unless you pass the secret directly to those methods.

```typescript
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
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
const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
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
  MaliPoPayConfig,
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
  MaliPoPayError,
  AuthenticationError,
  ValidationError,
  RateLimitError,
} from "malipopay";
```

## ESM vs CommonJS

The SDK supports both module systems.

### ESM (Recommended)

```typescript
import { MaliPoPay } from "malipopay";
```

Works with `"type": "module"` in your `package.json` or `.mts` files.

### CommonJS

```javascript
const { MaliPoPay } = require("malipopay");
```

Works with `"type": "commonjs"` (the Node.js default) or `.cjs` files.

### Dual Usage

If your project mixes ESM and CJS (e.g., main app is ESM but tests are CJS), both import styles work against the same package -- no configuration needed.

## Full Configuration Example

A production-ready setup with all options:

```typescript
import { MaliPoPay } from "malipopay";

const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  environment: process.env.NODE_ENV === "production" ? "production" : "uat",
  timeout: 45000,
  retries: 3,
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
