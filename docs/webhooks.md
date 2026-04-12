# Webhooks

When you initiate a mobile money collection, the payment does not complete immediately. The customer has to confirm the transaction on their handset, which can take seconds or minutes. Webhooks solve this by pushing real-time notifications to your server as soon as a payment completes, fails, or changes state.

Without webhooks you would need to poll `payments.verify()` in a loop -- which is wasteful, slow, and unreliable. With webhooks, MaliPoPay calls your server the moment something happens.

## How It Works

1. You register a webhook URL in your MaliPoPay dashboard.
2. When an event occurs (payment completed, invoice paid, etc.), MaliPoPay sends an HTTP POST to your URL with a JSON payload.
3. Your server verifies the signature, processes the event, and responds with a `200` status.

## Setting Up Your Webhook URL

1. Log in to [app.malipopay.co.tz](https://app.malipopay.co.tz).
2. Navigate to **Settings > Webhooks**.
3. Click **Add Endpoint** and enter your HTTPS URL (e.g., `https://yourdomain.co.tz/webhooks/malipopay`).
4. Copy the **Webhook Secret** -- you will need it to verify signatures.
5. Select which event types you want to receive, or choose "All events."

> **Important:** Your endpoint must be publicly reachable over HTTPS. During development, use the UAT environment and a tunneling tool like ngrok or expose your local server.

## Signature Verification

Every webhook request includes an `x-malipopay-signature` header containing an HMAC-SHA256 signature of the request body. **Always verify this signature before processing the event.** Without verification, an attacker could send fake payment confirmations to your endpoint.

The signature format is `sha256=<hex digest>`, computed as:

```
HMAC-SHA256(webhook_secret, raw_request_body)
```

## Express.js with webhookMiddleware

The SDK provides a ready-made Express middleware that handles signature verification, raw body parsing, and error responses for you.

```typescript
import express from "express";
import { MaliPoPay, webhookMiddleware } from "malipopay";

const app = express();

// The webhook route MUST use raw body parsing, not express.json().
// The middleware handles this internally, so just skip express.json()
// for this route.

app.post(
  "/webhooks/malipopay",
  webhookMiddleware({ secret: process.env.MALIPOPAY_WEBHOOK_SECRET! }),
  (req, res) => {
    const event = req.malipopayEvent!;

    console.log(`Received event: ${event.type}`);
    console.log(`Reference: ${event.reference}`);
    console.log(`Data:`, event.data);

    // Respond 200 immediately -- do heavy processing asynchronously
    res.json({ received: true });

    // Process the event in the background
    processEvent(event).catch(console.error);
  }
);

async function processEvent(event: { type: string; data: Record<string, unknown>; reference?: string }) {
  switch (event.type) {
    case "payment.completed":
      await db.orders.updateByReference(event.reference!, { status: "paid" });
      break;
    case "payment.failed":
      await db.orders.updateByReference(event.reference!, { status: "failed" });
      break;
    case "invoice.paid":
      await db.invoices.markPaid(event.data.invoiceId as string);
      break;
  }
}

app.listen(3000, () => console.log("Webhook server running on port 3000"));
```

## Raw Node.js HTTP Server

If you are not using Express, you can verify webhooks manually with the `Webhooks` class:

```typescript
import { createServer } from "node:http";
import { MaliPoPay } from "malipopay";

const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
  webhookSecret: process.env.MALIPOPAY_WEBHOOK_SECRET!,
});

const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/webhooks/malipopay") {
    // 1. Read the raw body
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk as Buffer);
    }
    const rawBody = Buffer.concat(chunks);

    // 2. Get the signature header
    const signature = req.headers["x-malipopay-signature"];
    if (!signature || typeof signature !== "string") {
      res.writeHead(400);
      res.end("Missing signature");
      return;
    }

    // 3. Verify and parse
    try {
      const event = client.webhooks.constructEvent(rawBody, signature);

      // 4. Respond immediately
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));

      // 5. Process asynchronously
      console.log(`Event: ${event.type}, Reference: ${event.reference}`);
    } catch (err) {
      console.error("Webhook verification failed:", err);
      res.writeHead(400);
      res.end("Invalid signature");
    }
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(3000);
```

## Event Types

MaliPoPay sends the following event types:

| Event Type                 | Trigger                                       |
| -------------------------- | --------------------------------------------- |
| `payment.completed`        | A payment (collection or disbursement) succeeds |
| `payment.failed`           | A payment fails (timeout, rejected, insufficient funds) |
| `collection.completed`     | A mobile money collection succeeds             |
| `collection.failed`        | A mobile money collection fails                |
| `disbursement.completed`   | A disbursement to mobile/bank succeeds         |
| `disbursement.failed`      | A disbursement fails                           |
| `invoice.paid`             | An invoice is fully paid                       |
| `invoice.overdue`          | An invoice passes its due date without payment |

### Event Payload Structure

Every webhook POST body follows this structure:

```json
{
  "type": "payment.completed",
  "reference": "MPP-abc123def456",
  "timestamp": "2024-06-15T10:30:00.000Z",
  "data": {
    "amount": 45000,
    "currency": "TZS",
    "phoneNumber": "255712345678",
    "status": "COMPLETED",
    "provider": "MPESA",
    "description": "Order #5678 - 2x Kilimanjaro T-Shirts"
  }
}
```

## Handling Each Event Type

```typescript
app.post(
  "/webhooks/malipopay",
  webhookMiddleware({ secret: process.env.MALIPOPAY_WEBHOOK_SECRET! }),
  (req, res) => {
    const event = req.malipopayEvent!;
    res.json({ received: true });

    switch (event.type) {
      // -- Payment events (covers all payment methods) --
      case "payment.completed":
        handlePaymentSuccess(event.reference!, event.data);
        break;

      case "payment.failed":
        handlePaymentFailure(event.reference!, event.data);
        break;

      // -- Collection-specific events --
      case "collection.completed":
        // Customer paid via mobile money
        creditMerchantAccount(event.reference!, event.data);
        break;

      case "collection.failed":
        // Customer did not confirm, or insufficient balance
        notifyCustomerRetry(event.data.phoneNumber as string, event.reference!);
        break;

      // -- Disbursement-specific events --
      case "disbursement.completed":
        // Salary, refund, or supplier payment landed
        markDisbursementComplete(event.reference!);
        break;

      case "disbursement.failed":
        // Recipient number invalid, network issue, etc.
        queueDisbursementRetry(event.reference!);
        break;

      // -- Invoice events --
      case "invoice.paid":
        closeInvoice(event.data.invoiceId as string);
        break;

      case "invoice.overdue":
        sendPaymentReminder(event.data.invoiceId as string);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }
);
```

## Best Practices

### Respond 200 Immediately

MaliPoPay expects a `200` response within 15 seconds. If your endpoint does not respond in time, the delivery is considered failed and will be retried. Do your heavy processing (database writes, emails, downstream API calls) **after** sending the response.

```typescript
// Good: respond first, process later
res.json({ received: true });
processEvent(event).catch(console.error);

// Bad: process first, then respond
await processEvent(event);  // If this takes >15s, MaliPoPay retries
res.json({ received: true });
```

### Idempotency

MaliPoPay may deliver the same event more than once (due to retries, network issues, etc.). Use the `reference` field as an idempotency key to avoid processing the same payment twice.

```typescript
async function handlePaymentSuccess(reference: string, data: Record<string, unknown>) {
  // Check if we already processed this event
  const existing = await db.orders.findByReference(reference);
  if (existing?.status === "paid") {
    console.log(`Already processed ${reference}, skipping`);
    return;
  }

  await db.orders.update(reference, {
    status: "paid",
    paidAt: new Date(),
    amount: data.amount,
  });

  await sendReceiptEmail(existing!.customerEmail, reference);
}
```

### Log Everything

Log the raw event type and reference for every webhook you receive. This makes debugging payment issues much easier:

```typescript
console.log(`[webhook] ${event.type} ref=${event.reference} ts=${event.timestamp}`);
```

### Always Verify Signatures

Never skip signature verification, even in development. The `webhookMiddleware` and `constructEvent` methods handle this for you -- do not parse the JSON body directly without verifying first.

### Handle Unknown Event Types Gracefully

New event types may be added in the future. Always include a `default` case in your switch statement that logs the event without crashing.

## Testing Webhooks Locally

During development, use the **UAT environment** which mirrors production behavior without moving real money.

1. Start your local server on port 3000.
2. Use a tunneling tool to expose it:
   ```bash
   ngrok http 3000
   ```
3. Copy the ngrok URL (e.g., `https://a1b2c3.ngrok.io/webhooks/malipopay`) into your MaliPoPay dashboard webhook settings.
4. Initiate a test collection in UAT:
   ```typescript
   const client = new MaliPoPay(process.env.MALIPOPAY_API_KEY!, {
     environment: "uat",
     webhookSecret: process.env.MALIPOPAY_WEBHOOK_SECRET!,
   });

   await client.payments.collect({
     description: "Webhook test",
     amount: 1000,
     phoneNumber: "255712345678",
   });
   ```
5. The UAT environment simulates the customer confirming the payment and sends a webhook to your ngrok URL.

## Next Steps

- [Payments](./payments.md) -- initiate collections and disbursements
- [Error Handling](./error-handling.md) -- handle API errors in your webhook handler
- [Configuration](./configuration.md) -- configure the webhook secret in the SDK
