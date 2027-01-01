# Webhooks

When you initiate a mobile money collection, the payment does not complete immediately. The customer has to confirm the transaction on their handset, which can take seconds or minutes. Webhooks solve this by pushing real-time notifications to your server as soon as a payment completes, fails, or changes state.

Without webhooks you would need to poll `payments.verify()` in a loop -- which is wasteful, slow, and unreliable. With webhooks, Malipopay calls your server the moment something happens.

## How It Works

1. You register a webhook URL in your Malipopay dashboard.
2. When an event occurs (payment confirmed, invoice paid, etc.), Malipopay sends an HTTP POST to your URL with a JSON payload.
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

**Use the body exactly as it arrived.** The signature is over those bytes. A body that was read into an object and written out again can differ in a space or in the order of the fields, and is then refused.

### When you change the webhook secret

If the old and the new secret work side by side for a time, every message carries two signatures:

| Header | Made with |
| --- | --- |
| `X-Malipopay-Signature` | the old secret |
| `X-Malipopay-Signature-New` | the new secret |

After that time there is only `X-Malipopay-Signature`, made with the new secret. The SDK checks the one header you hand it. To change over without losing a message, check `X-Malipopay-Signature` with the secret you have now. If it does not fit and the second header is there, check that one with the same secret. Refuse the message when neither fits.

## Express.js with webhookMiddleware

The SDK provides a ready-made Express middleware that handles signature verification, raw body parsing, and error responses for you.

```typescript
import express from "express";
import { webhookMiddleware, type WebhookEvent } from "malipopay";

const app = express();

// Do not put express.json() in front of this route: the signature is over the
// exact bytes that arrived.
app.post(
  "/webhooks/malipopay",
  webhookMiddleware({ secret: process.env.MALIPOPAY_WEBHOOK_SECRET! }),
  (req, res) => {
    const event = req.malipopayEvent!;
    console.log(`Received ${event.event} for ${event.reference}`);

    // Answer first, then do the heavy work.
    res.json({ received: true });
    processEvent(event).catch(console.error);
  }
);

async function processEvent(event: WebhookEvent) {
  switch (event.event) {
    case "payment.confirmed":
      // Also comes for a part payment. paidInFull is further down in this guide.
      if (await paidInFull(event)) {
        console.log(`Paid in full: ${event.reference}`);
        await db.orders.update(event.customerReference, { status: "paid", amount: event.amount });
      } else {
        console.log(`Not paid in full: ${event.reference}, ${event.amount}, ${event.status}`);
      }
      break;
    case "payment.failed":
      await db.orders.update(event.customerReference, { status: "failed", reason: event.message });
      break;
    case "payment.refunded":
      // amount is what went back. It can be a part, and then the order is still paid.
      await db.orders.update(event.customerReference, { refunded: event.amount });
      break;
    default:
      console.log(`Nothing to do for ${event.event}`);
  }
}

app.listen(3000, () => console.log("Webhook server running on port 3000"));
```

## Raw Node.js HTTP Server

If you are not using Express, you can verify webhooks manually with the `Webhooks` class:

```typescript
import { createServer } from "node:http";
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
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
      console.log(`Event: ${event.event}, Reference: ${event.reference}`);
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

The name is in `event`:

| Event | When |
| --- | --- |
| `payment.confirmed` | Money arrived. `status` is `SUCCESSFUL` or `PAID`, or `PARTIAL` when only part of the amount has arrived |
| `payment.failed` | A collection failed, was rejected, was cancelled or expired |
| `payment.refunded` | A collection was refunded or reversed, in whole or in part. `amount` is what went back: compare it with what was paid |
| `payout.approved` | A payout was approved. The money has not arrived yet |
| `payout.confirmed` | A payout arrived |
| `payout.failed` | A payout failed |
| `deposit.received` | You added money to your own wallet at a bank. It belongs to no order |
| `invoice.created`, `invoice.updated`, `invoice.paid`, `invoice.cancelled` | An invoice changed. The details are in `invoice` |
| `sms.delivered`, `sms.failed` | An SMS was delivered, or was not |

Nothing is sent while a payment is still waiting or being processed.

### What a message looks like

All fields are at the top level. There is no `data` field.

```json
{
  "timestamp": "20270101091530",
  "reference": "ML00001",
  "customerReference": "ORDER-1001",
  "amount": 45000,
  "merchantAccountId": "DUKA LA ASHA",
  "status": "SUCCESSFUL",
  "type": "CHARGE",
  "customer": {
    "firstname": "Asha",
    "lastname": "Juma",
    "phoneNumber": "255700000001",
    "mno": "Vodacom"
  },
  "transactionId": "MP270101000001",
  "payloadSignature": "de2e4295896f7563046781e041bf8b7ecfd8bbc6808f4366d832f43100e77317",
  "event": "payment.confirmed",
  "service": "Collection",
  "message": "The payment was received.",
  "code": 91000,
  "channel": "MOBILE",
  "collections": [
    {
      "channel": "MOBILE",
      "amount": 45000,
      "provider": "Vodacom"
    }
  ]
}
```

| Field | What it is |
| --- | --- |
| `event` | What happened. Use this to decide what to do |
| `reference` | Malipopay's reference for the payment |
| `customerReference` | Your own reference, when you sent one |
| `status` | The payment's status |
| `amount` | What has been paid so far, or what was sent or refunded. `0` when nothing was paid |
| `type` | The kind of payment, such as `CHARGE` (money in) or `PAYOUT` (money out). It is not the event |
| `message` | One sentence you can show to a person |
| `code` | The outcome as a number, the same for every network. `91051` means that the customer cancelled |
| `channel`, `collections` | Money in only: how it was paid |

### Is the order paid in full?

`payment.confirmed` also comes when only part of the amount has arrived. So check two things before you hand over anything: `status` is `SUCCESSFUL` or `PAID`, and `amount` is at least what the order costs.

```typescript
/** True when the whole order is paid. */
async function paidInFull(event: WebhookEvent): Promise<boolean> {
  const total = await orderTotal(event.customerReference); // from your own records
  const paid = event.status === "SUCCESSFUL" || event.status === "PAID";
  return paid && total !== undefined && event.amount >= total;
}
```

`orderTotal` is your own function: what the order costs in your own records. Do not take the price from the message. `amount` is everything that has come in through Malipopay so far, not only the last part. If you also took cash for the order, it is not in `amount`: look at that order yourself.

### If you used version 1.1.0 or older

The old guide told you to read `event.type` and `event.data`, and to look for names such as `payment.completed`. Malipopay never sent those, so that code never saw a payment. Read `event.event` instead, and take `reference`, `amount` and `status` from the event itself.

## Best Practices

### Respond 200 Immediately

Malipopay waits 30 seconds for a `2xx` answer. Without one, it sends the same message again, up to 5 times in all: after 1 minute, 5 minutes, 15 minutes and 1 hour. Do your heavy processing (database writes, emails, downstream API calls) **after** sending the response.

```typescript
// Good: respond first, process later
res.json({ received: true });
processEvent(event).catch(console.error);

// Bad: process first, then respond
await processEvent(event);  // If this takes more than 30s, Malipopay sends it again
res.json({ received: true });
```

### Handle the Same Message Twice

The same message can arrive more than once. Look at what you already stored before you act. Use `reference`, `event` and `amount` together: one payment can be paid in parts, or confirmed and refunded later, and every message carries the same reference.

```typescript
async function handleOnce(event: WebhookEvent) {
  const key = `${event.reference}:${event.event}:${event.amount}`;
  if (await db.webhooks.exists(key)) return; // already done

  await processEvent(event);
  await db.webhooks.save(key); // last: when the work fails, the message comes again
}
```

**Two copies can arrive at the same moment.** Then both find nothing stored. Take a lock on the `reference` while you handle a message, or write a unique key of `reference`, `event` and `amount` in the same database transaction as the change to the order.

**An old message can arrive late.** When a message comes again, it keeps the `timestamp` it was first made with, and that can be more than an hour ago. Store the `timestamp` of the last message you handled for each `reference`, and do not change the order for an older one. Otherwise a late `payment.confirmed` makes a refunded payment look paid.

### Log Everything

Log the event name and reference for every webhook you receive. This makes debugging payment issues much easier:

```typescript
console.log(`[webhook] ${event.event} ref=${event.reference} ts=${event.timestamp}`);
```

### Always Verify Signatures

Never skip signature verification, even in development. The `webhookMiddleware` and `constructEvent` methods handle this for you -- do not parse the JSON body directly without verifying first.

### Handle Unknown Event Types Gracefully

New events may be added. The SDK hands them to you with their name in `event`, also when this version does not know them. Always include a `default` case in your switch statement that logs the event without crashing.

## Testing Webhooks Locally

During development, use the **UAT environment** which mirrors production behavior without moving real money.

1. Start your local server on port 3000.
2. Use a tunneling tool to expose it:
   ```bash
   ngrok http 3000
   ```
3. Copy the ngrok URL (e.g., `https://a1b2c3.ngrok.io/webhooks/malipopay`) into your Malipopay dashboard webhook settings.
4. Initiate a test collection in UAT:
   ```typescript
   const client = new Malipopay(process.env.MALIPOPAY_API_KEY!, {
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

- [Payments](./payments.md) -- collect money, and share payment links
- [Error Handling](./error-handling.md) -- handle API errors in your webhook handler
- [Configuration](./configuration.md) -- configure the webhook secret in the SDK
