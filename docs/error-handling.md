# Error Handling

The Malipopay SDK uses a typed error hierarchy so you can catch specific problems and respond appropriately -- whether that means retrying the request, showing a message to the user, or alerting your team.

## Error Class Hierarchy

All SDK errors extend `MalipopayError`, which extends the built-in `Error`:

```
Error
  └── MalipopayError            (base class for all SDK errors)
        ├── AuthenticationError  (401 -- invalid or missing API key)
        ├── PermissionError      (403 -- key lacks required permissions)
        ├── NotFoundError        (404 -- resource does not exist)
        ├── ValidationError      (422 -- invalid request parameters)
        ├── RateLimitError       (429 -- too many requests)
        ├── ApiError             (5xx -- server-side errors)
        └── ConnectionError      (network failure, timeout)
```

Every error has these properties:

| Property     | Type                | Description                                |
| ------------ | ------------------- | ------------------------------------------ |
| `message`    | `string`            | Human-readable error description           |
| `statusCode` | `number | undefined`| HTTP status code (if applicable)           |
| `code`       | `number | undefined`| Malipopay-specific error code              |
| `details`    | `string | undefined`| Additional context from the API            |

## Catching Specific Errors

Import the error classes you need and use `instanceof` checks:

```typescript
import {
  Malipopay,
  MalipopayError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ApiError,
  ConnectionError,
} from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

try {
  const payment = await client.payments.collect({
    description: "Order #1234",
    amount: 45000,
    phoneNumber: "255712345678",
  });
} catch (error) {
  if (error instanceof AuthenticationError) {
    // 401 -- Your API key is invalid or expired
    console.error("Bad API key. Check MALIPOPAY_API_KEY in your .env file.");
    // Do NOT retry -- fix the key first

  } else if (error instanceof PermissionError) {
    // 403 -- Key is valid but lacks permission for this operation
    console.error("Your API key cannot perform this action. Check your permissions at app.malipopay.co.tz.");

  } else if (error instanceof NotFoundError) {
    // 404 -- The resource does not exist
    console.error("Payment or customer not found.");

  } else if (error instanceof ValidationError) {
    // 422 -- Bad request data
    console.error("Invalid parameters:", error.message);
    if (error.fields) {
      // `fields` maps field names to error messages
      for (const [field, msg] of Object.entries(error.fields)) {
        console.error(`  ${field}: ${msg}`);
      }
    }

  } else if (error instanceof RateLimitError) {
    // 429 -- Too many requests
    console.error(`Rate limited. Retry after ${error.retryAfter ?? "a few"} seconds.`);

  } else if (error instanceof ApiError) {
    // 5xx -- Server-side issue
    console.error(`Server error (${error.statusCode}): ${error.message}`);

  } else if (error instanceof ConnectionError) {
    // Network failure, DNS error, or timeout
    console.error("Cannot reach Malipopay API:", error.message);

  } else if (error instanceof MalipopayError) {
    // Catch-all for any other SDK error
    console.error("Malipopay error:", error.message);

  } else {
    // Not a Malipopay error at all
    throw error;
  }
}
```

## Retry Strategies

The SDK automatically retries on `429` and `5xx` errors (up to the configured `retries` count, default 2). But if you need custom retry logic, here are patterns for each retryable error.

### Retrying Rate Limit Errors

`RateLimitError` includes a `retryAfter` property (in seconds) from the `Retry-After` header. Always respect this value:

```typescript
async function collectWithRetry(
  client: Malipopay,
  params: { description: string; amount: number; phoneNumber: string },
  maxAttempts = 3
) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await client.payments.collect(params);
    } catch (error) {
      if (error instanceof RateLimitError && attempt < maxAttempts - 1) {
        const waitSeconds = error.retryAfter ?? 5;
        console.log(`Rate limited. Waiting ${waitSeconds}s before retry...`);
        await new Promise((r) => setTimeout(r, waitSeconds * 1000));
        continue;
      }
      throw error;
    }
  }
}
```

### Retrying Server Errors

For `ApiError` (5xx), use exponential backoff:

```typescript
async function collectWithBackoff(
  client: Malipopay,
  params: { description: string; amount: number; phoneNumber: string },
  maxAttempts = 3
) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await client.payments.collect(params);
    } catch (error) {
      if (error instanceof ApiError && attempt < maxAttempts - 1) {
        const delayMs = Math.min(1000 * 2 ** attempt, 10000); // 1s, 2s, 4s... max 10s
        console.log(`Server error (${error.statusCode}). Retrying in ${delayMs}ms...`);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw error;
    }
  }
}
```

### Do NOT Retry These

- **AuthenticationError** -- your key is wrong. Fix it, don't retry.
- **PermissionError** -- your key lacks access. Contact support or use a different key.
- **ValidationError** -- your request data is invalid. Fix the parameters.
- **NotFoundError** -- the resource does not exist. Check the ID or reference.

## Logging Errors Properly

When logging SDK errors, include the status code and any additional details for debugging:

```typescript
function logMalipopayError(error: MalipopayError) {
  const entry = {
    errorType: error.constructor.name,
    message: error.message,
    statusCode: error.statusCode,
    code: error.code,
    details: error.details,
    timestamp: new Date().toISOString(),
  };

  if (error instanceof ApiError || error instanceof ConnectionError) {
    // These are operational issues -- alert your monitoring
    console.error("[malipopay] ALERT:", JSON.stringify(entry));
  } else {
    // These are usually client errors -- log for debugging
    console.warn("[malipopay] WARN:", JSON.stringify(entry));
  }
}
```

## Common Errors and Solutions

| Error | Typical Cause | Solution |
| ----- | ------------- | -------- |
| `AuthenticationError: Invalid API key` | Wrong key, expired key, or missing `MALIPOPAY_API_KEY` env var | Generate a new key at Settings > API Keys. Check that `.env` is loaded. |
| `ValidationError: phoneNumber is required` | Missing `phoneNumber` in collection request | Pass `phoneNumber` in the format `255xxxxxxxxx` (12 digits). |
| `ValidationError: Invalid phone number` | Phone number in wrong format (e.g., `0712345678` or `+255...`) | Use international format without the `+`: `255712345678`. |
| `ValidationError: amount must be greater than 0` | Amount is zero, negative, or not a number | Pass a positive integer in TZS (e.g., `15000` for TZS 15,000). |
| `NotFoundError: Resource not found` | Wrong payment reference or customer ID | Verify the reference exists. Check for typos. |
| `RateLimitError: Rate limit exceeded` | Too many API calls in a short window | Wait for `retryAfter` seconds. Consider batching requests. |
| `ApiError: Internal server error` | Transient Malipopay server issue | Retry with backoff. If persistent, contact support. |
| `ConnectionError: Request timed out` | Slow network or Malipopay API is unreachable | Check your network. Increase `timeout` in the constructor. Retry. |

## Error Handling in Express Routes

A practical pattern for Express APIs that use Malipopay:

```typescript
import express from "express";
import {
  Malipopay,
  ValidationError,
  NotFoundError,
  RateLimitError,
  MalipopayError,
} from "malipopay";

const app = express();
const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

app.post("/checkout", express.json(), async (req, res) => {
  try {
    const payment = await client.payments.collect({
      description: `Order ${req.body.orderId}`,
      amount: req.body.amount,
      phoneNumber: req.body.phone,
    });

    res.json({ reference: payment.reference, status: payment.status });
  } catch (error) {
    if (error instanceof ValidationError) {
      res.status(422).json({ error: error.message, fields: error.fields });
    } else if (error instanceof RateLimitError) {
      res.status(429).json({
        error: "Too many requests. Please try again shortly.",
        retryAfter: error.retryAfter,
      });
    } else if (error instanceof MalipopayError) {
      console.error("Malipopay error:", error);
      res.status(502).json({ error: "Payment service error. Please try again." });
    } else {
      throw error; // Let Express error handler deal with it
    }
  }
});
```

## Next Steps

- [Webhooks](./webhooks.md) -- handle errors in webhook processing
- [Configuration](./configuration.md) -- tune timeout and retry settings
- [Payments](./payments.md) -- payment flows that may throw errors
