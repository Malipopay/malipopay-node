# SMS

Malipopay includes SMS messaging alongside payments, so you can send transaction receipts, payment reminders, OTP codes, and promotional messages through a single integration.

## Sending a Single SMS

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const result = await client.sms.send({
  sender: "MYSHOP",                    // Your registered Sender ID
  phoneNumber: "255712345678",          // Recipient in international format
  message: "Your order #5678 has been confirmed. Total: TZS 45,000. Thank you!",
});

console.log(result); // { success: true, code: 200, message: "SMS sent" }
```

### Parameters

| Field         | Type     | Required | Description                                           |
| ------------- | -------- | -------- | ----------------------------------------------------- |
| `sender`      | `string` | Yes      | Your registered Sender ID (max 11 characters)         |
| `phoneNumber` | `string` | Yes      | Recipient number in `255xxxxxxxxx` format             |
| `message`     | `string` | Yes      | Message body (max 918 characters / 6 SMS segments)    |
| `provider`    | `string` | No       | Force a specific SMS route (usually auto-detected)    |

## Bulk SMS

Send the same message to multiple recipients in one call. This is more efficient than looping through individual `send()` calls -- the API handles delivery to all numbers in a single request.

```typescript
const result = await client.sms.sendBulk({
  sender: "MYSHOP",
  phoneNumber: [
    "255712345678",
    "255754321000",
    "255687654321",
    "255622111222",
  ],
  message: "Flash Sale! 30% off all items this weekend at MYSHOP. Visit our store or order online.",
});

console.log(result);
```

### Parameters

| Field         | Type       | Required | Description                                       |
| ------------- | ---------- | -------- | ------------------------------------------------- |
| `sender`      | `string`   | Yes      | Your registered Sender ID                         |
| `phoneNumber` | `string[]` | Yes      | Array of recipient numbers in `255xxxxxxxxx` format |
| `message`     | `string`   | Yes      | Message body (same message sent to all recipients) |
| `provider`    | `string`   | No       | Force a specific SMS route                        |

## Scheduling SMS for Later Delivery

Schedule messages to be sent at a specific date and time. Useful for appointment reminders, payment due date alerts, or timed promotions.

```typescript
const result = await client.sms.schedule({
  sender: "MYSHOP",
  phoneNumber: ["255712345678", "255754321000"],
  message: "Reminder: Your invoice INV-0042 of TZS 1,770,000 is due tomorrow. Pay via M-Pesa to avoid late fees.",
  date: "2024-07-15T09:00:00.000Z",  // ISO 8601 format, UTC
});

console.log(result);
```

### Parameters

| Field         | Type       | Required | Description                                        |
| ------------- | ---------- | -------- | -------------------------------------------------- |
| `sender`      | `string`   | Yes      | Your registered Sender ID                          |
| `phoneNumber` | `string[]` | Yes      | Array of recipient numbers                         |
| `message`     | `string`   | Yes      | Message body                                       |
| `date`        | `string`   | Yes      | Delivery time in ISO 8601 format (e.g., `2024-07-15T09:00:00.000Z`) |

> **Tip:** Schedule messages during business hours (8 AM - 6 PM EAT) for better read rates. Avoid sending promotional SMS late at night.

## Listing and Searching SMS

### List Recent Messages

```typescript
const messages = await client.sms.list();
```

### List with Pagination

```typescript
const messages = await client.sms.list({ page: 1, limit: 25 });
```

### Get a Specific SMS

```typescript
const sms = await client.sms.get("64a1b2c3d4e5f6a7b8c9d0e1");
```

### Search Messages

```typescript
const results = await client.sms.search({ query: "invoice" });
```

## Sender ID Guidelines

A Sender ID is the name that appears as the "from" field on the recipient's phone. In Tanzania, Sender IDs are subject to the following rules:

- **Maximum 11 characters** -- alphanumeric only, no spaces or special characters.
- **Must be registered** -- contact Malipopay support to register your Sender ID before use. Unregistered IDs may be replaced with a default number.
- **One ID per business** is typical, but you can register multiple (e.g., `MYSHOP` for transactional, `MYSHOPPROMO` for marketing).
- **Avoid generic names** like `INFO`, `ALERT`, or `SMS` -- these are often blocked by carriers.

## Common Patterns

### Payment Receipt

```typescript
async function sendReceipt(phone: string, reference: string, amount: number) {
  await client.sms.send({
    sender: "MYSHOP",
    phoneNumber: phone,
    message: `Payment received! Ref: ${reference}. Amount: TZS ${amount.toLocaleString()}. Thank you for shopping with us.`,
  });
}
```

### Invoice Reminder (Scheduled)

```typescript
async function scheduleInvoiceReminder(
  phones: string[],
  invoiceRef: string,
  amount: number,
  due: string
) {
  // Send reminder one day before due date
  const reminderDate = new Date(due);
  reminderDate.setDate(reminderDate.getDate() - 1);
  reminderDate.setHours(9, 0, 0, 0); // 9 AM

  await client.sms.schedule({
    sender: "MYSHOP",
    phoneNumber: phones,
    message: `Reminder: Invoice ${invoiceRef} of TZS ${amount.toLocaleString()} is due tomorrow. Please make payment to avoid late fees.`,
    date: reminderDate.toISOString(),
  });
}
```

### Post-Collection Confirmation

```typescript
// Call this from your webhook handler. paidInFull is in the webhook guide:
// payment.confirmed also comes for a part payment.
async function onPaymentConfirmed(event: WebhookEvent) {
  const phoneNumber = event.customer?.phoneNumber;
  if (event.event !== "payment.confirmed" || !phoneNumber) return;
  if (!(await paidInFull(event))) return;

  await client.sms.send({
    sender: "MYSHOP",
    phoneNumber,
    message: `Confirmed: TZS ${event.amount.toLocaleString()} received. Ref: ${event.reference}. Thank you!`,
  });
}
```

## Next Steps

- [Payments](./payments.md) -- collect money and share payment links
- [Webhooks](./webhooks.md) -- trigger SMS from payment events
- [Error Handling](./error-handling.md) -- handle SMS delivery errors
