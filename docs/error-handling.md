# Error Handling

The Malipopay SDK uses a typed error hierarchy so you can catch specific problems and respond appropriately -- whether that means checking a payment, showing a message to the user, or alerting your team.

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
    // 5xx -- Server-side issue. The payment may exist: check before sending again
    console.error(`Server error (${error.statusCode}): ${error.message}`);

  } else if (error instanceof ConnectionError) {
    // Network failure or timeout. The payment may exist: check before sending again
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

## When a Payment Call Gets No Clear Answer

A `ConnectionError` (timeout or lost connection) or an `ApiError` (5xx, such as a `504`) means "not known". It does not mean that the payment failed: Malipopay may have created it and sent the prompt. Read the payment by its reference, and never send it again:

```typescript
// Your own reference, saved before you call. It is how you find the payment again.
const reference = "ORDER-5678";

try {
  await client.payments.collect({
    reference,
    description: "Order #5678",
    amount: 45000,
    phoneNumber: "255712345678",
  });
} catch (error) {
  if (error instanceof ConnectionError || error instanceof ApiError) {
    // No clear answer. Look it up.
    const found = await client.payments.search({ customerReference: reference });
    if (found.docs.length > 0) {
      // A payment is there: follow its status. Do not collect again.
    } else {
      // Nothing is there yet. Look again in a few minutes. Do not send it again.
    }
  } else {
    throw error;
  }
}
```

Two things make this work:

- **Send your own `reference` with every payment**, unique for each order, and save it before the call. Malipopay stores it as `customerReference`. It is a label for finding the payment; it does not stop a second one.
- **Check the status before you act.** A payment that is still pending can be paid at any moment.

If nothing has appeared after 10 minutes, let a person check the payments in your dashboard before anyone starts a new one.

For a payout, look at its status before you approve or send it again.

## What the SDK Repeats by Itself

Reads are repeated up to 2 times after a `429`, a `5xx` or a timeout. Calls that create, send or change something are always sent once. [`retries`](./configuration.md#retries) changes the number for reads only.

### Rate Limits

`RateLimitError` has a `retryAfter` property in seconds, from the `Retry-After` header. The limit refuses a request before any payment is made, so after that wait you can send a collection again:

```typescript
if (error instanceof RateLimitError) {
  const waitSeconds = error.retryAfter ?? 60;
  // Put the order back in your queue and send it after waitSeconds.
}
```

On `payments.retry`, a 429 means a prompt is already on its way. Wait for its result.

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
| `ApiError: Internal server error` | Transient Malipopay server issue | For a payment, check its status by reference first. If it persists, contact support. |
| `ConnectionError: Request timed out` | Slow network or Malipopay API is unreachable | For a payment, check its status by reference first. Then check your network, or increase `timeout`. |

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
      // Do not ask the customer to pay again yet: the payment may exist.
      res.status(502).json({ error: "We are checking your payment. Please wait." });
    } else {
      throw error; // Let Express error handler deal with it
    }
  }
});
```

## Next Steps

- [Webhooks](./webhooks.md) -- handle errors in webhook processing
- [Configuration](./configuration.md) -- set the timeout, and what is repeated
- [Payments](./payments.md) -- payment flows that may throw errors
