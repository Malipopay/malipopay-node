# Payments

Payments are the core of Malipopay. The SDK supports three payment flows: **Collection** (receiving money), **Disbursement** (sending money out), and **Payment Links** (shareable payment pages). All amounts are in the smallest currency unit -- for TZS, this means whole shillings (e.g., `15000` = TZS 15,000).

## Payment Types at a Glance

| Type           | Direction        | Method                      | When to use                                |
| -------------- | ---------------- | --------------------------- | ------------------------------------------ |
| Collection     | Customer -> You  | `payments.collect()`        | Receive payment for goods/services         |
| Disbursement   | You -> Recipient | `payments.disburse()`       | Pay suppliers, salaries, refunds           |
| Payment Link   | Customer -> You  | `payments.createLink()`     | Share a payment page via SMS or WhatsApp   |
| Generic        | Either           | `payments.initiate()`       | Advanced: full control over payment mode   |

## Mobile Money Collection

When you collect via mobile money, Malipopay sends a USSD push to the customer's phone. The customer confirms the payment on their handset (entering their PIN), and the funds settle into your Malipopay account.

### Supported Providers

- **M-Pesa** (Vodacom Tanzania) -- phone numbers starting with `2557xx`
- **Airtel Money** (Airtel Tanzania) -- phone numbers starting with `25578x`, `25568x`
- **Tigo Pesa / MiX by Yas** -- phone numbers starting with `25571x`, `25565x`
- **Halotel** -- phone numbers starting with `25562x`

The SDK automatically routes to the correct provider based on the phone number prefix.

### Basic Collection

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const payment = await client.payments.collect({
  description: "Order #5678 - 2x Kilimanjaro T-Shirts",
  amount: 45000,       // TZS 45,000
  phoneNumber: "255712345678",  // Customer's M-Pesa number
});

console.log(payment.reference); // "MPP-abc123..."
console.log(payment.status);    // "PROCESSING": waiting for the customer to confirm
```

After this call returns, the customer sees a USSD prompt on their phone. The payment then becomes `SUCCESSFUL` or `FAILED`, depending on their action.

### Collection with a Custom Reference

Provide your own reference to correlate payments with your internal system:

```typescript
const payment = await client.payments.collect({
  description: "Invoice INV-2024-0042",
  amount: 150000,
  phoneNumber: "255784567890",
  reference: "INV-2024-0042",  // Your internal reference
});
```

## Disbursement

Disbursements send money from your Malipopay account to a mobile money wallet or bank account. Common uses: paying suppliers, sending salary, processing refunds.

```typescript
const payout = await client.payments.disburse({
  description: "Salary - January 2024 - John Doe",
  amount: 800000,         // TZS 800,000
  phoneNumber: "255654321000",
});

console.log(payout.reference); // "MPP-xyz789..."
console.log(payout.status);    // "PENDING"
```

> **Important:** Disbursements debit your Malipopay float balance. Ensure you have sufficient funds before initiating a payout.

## Payment Verification

After initiating a collection, the payment is still open. You should verify the payment to check its final state. There are two approaches:

### Approach 1: Poll for Status

```typescript
async function waitForPayment(client: Malipopay, reference: string): Promise<PaymentResponse> {
  const maxAttempts = 10;
  const delayMs = 5000; // 5 seconds between checks

  for (let i = 0; i < maxAttempts; i++) {
    const result = await client.payments.verify(reference);

    if (result.status === "SUCCESSFUL" || result.status === "PAID") {
      console.log("Payment successful!");
      return result;
    }

    if (["FAILED", "REJECTED", "CUSTOMER_REJECTED", "CANCELLED", "EXPIRED"].includes(result.status)) {
      throw new Error(`Payment ${result.status}: ${reference}`);
    }

    // Still open: wait and look again
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  // Not an answer: the customer can still pay. Keep checking, do not collect again.
  throw new Error(`Payment ${reference} is still open`);
}

// Usage
const payment = await client.payments.collect({
  description: "Order #9999",
  amount: 30000,
  phoneNumber: "255712345678",
});

const confirmed = await waitForPayment(client, payment.reference);
```

### Approach 2: Use Webhooks (Recommended)

Instead of polling, configure a webhook endpoint to receive real-time notifications. See the [Webhooks Guide](./webhooks.md) for setup instructions. This is more efficient and reliable for production systems.

The typical flow is:

1. Call `payments.collect()` -- returns immediately with `PENDING` status
2. Return a "payment initiated" response to your frontend
3. Receive a `payment.confirmed` or `payment.failed` webhook
4. Update your order/invoice status accordingly

## Payment Links

Payment links create a shareable URL that customers can use to pay. They are useful when you do not know the customer's phone number upfront or want to send a payment page via SMS, WhatsApp, or email.

```typescript
const link = await client.payments.createLink({
  amount: 50000,
  phoneNumber: "255712345678",  // Customer's phone number
});

console.log(link.link);  // "https://pay.malipopay.co.tz/..."
// Send this URL to the customer via SMS, WhatsApp, or email
```

### Payment Link V2

The V2 endpoint provides an updated payment link creation flow:

```typescript
const link = await client.payments.createLinkV2({
  amount: 75000,
  phoneNumber: "255784567890",
});
```

## Advanced: Generic Payment Initiation

For full control over the payment, use `payments.initiate()` with a `PaymentMethodDetails` object:

```typescript
const payment = await client.payments.initiate({
  mode: "CHARGE",           // "CHARGE" for collection, "PAYOUT" for disbursement
  amount: 100000,
  currency: "TZS",
  paymentMethodDetails: {
    type: "MOBILE_MONEY",
    phoneNumber: "255712345678",
    provider: "MPESA",       // Explicit provider selection
  },
  customer: {
    phoneNumber: "255712345678",
    firstname: "Amina",
    lastname: "Hassan",
    email: "amina@example.com",
  },
});
```

Available modes:
- `"CHARGE"` -- collect money from the customer
- `"PAYOUT"` -- send money to the recipient
- `"REFUND"` -- reverse a previous charge

Available payment method types:
- `"MOBILE_MONEY"` -- M-Pesa, Airtel Money, Tigo Pesa, Halotel
- `"BANK"` -- bank transfer (provide `bankCode` and `accountNumber`)
- `"CARD"` -- card payments
- `"USSD"` -- USSD-based payments

## Payment Approval

Some payments may require explicit approval (depending on your account settings or payment amount thresholds):

```typescript
// Approve a pending payment
await client.payments.approve({
  reference: "MPP-abc123",
  approved: true,
});

// Confirm the approval
await client.payments.confirmApproval({
  reference: "MPP-abc123",
  approved: true,
});

// Reject a payment
await client.payments.approve({
  reference: "MPP-abc123",
  approved: false,
});
```

## Retry Failed Collections

If a collection has failed (e.g., the customer did not respond to the USSD prompt in time), you can send the prompt again. Check its status first: a payment that is still pending can still be paid, and another prompt could make the customer pay twice.

```typescript
await client.payments.retry("MPP-abc123"); // sends a new USSD prompt
```

> **Note:** Only failed collections can be retried. Completed or reversed payments cannot be retried.

## Searching and Listing Payments

### List All Payments

```typescript
const page = await client.payments.list();
console.log(page.totalDocs); // how many there are
for (const payment of page.docs) console.log(payment.reference, payment.status);
```

### List with Filters

```typescript
const payments = await client.payments.list({
  status: "SUCCESSFUL",
  dateFrom: "2024-01-01",
  dateTo: "2024-01-31", // included
  page: 1,
  limit: 50,
});
```

### Search Payments

```typescript
const results = await client.payments.search({
  customerReference: "ORDER-5678", // your own reference
  status: "SUCCESSFUL",
});
```

### Get a Specific Payment

```typescript
// By Malipopay reference
const payment = await client.payments.get("MPP-abc123");

// Verify payment (also fetches current status)
const verified = await client.payments.verify("MPP-abc123");
```

## Payment Reports

Generate a payment report for a date range:

```typescript
const report = await client.payments.report({
  from: "2024-01-01",
  to: "2024-03-31",
});
```

## Payment Statuses

| Status | Meaning |
| ------ | ------- |
| `SUCCESSFUL`, `PAID` | The money arrived |
| `PARTIAL` | Part of the amount arrived, the rest can still be paid |
| `PENDING`, `PROCESSING`, `PROCESSED`, `APPROVED` | Still open: the customer can still pay, or the payout is on its way |
| `AWAITING_APPROVAL` | Waiting for someone in your business to approve it |
| `SUSPENDED` | Paused by your business |
| `FAILED`, `REJECTED`, `CUSTOMER_REJECTED`, `CANCELLED`, `EXPIRED` | Closed without payment |

Treat a status you do not know as still open, and do not collect again because of it.

## Common Patterns

### E-commerce Checkout

```typescript
async function processCheckout(orderId: string, amount: number, phone: string) {
  try {
    // 1. Initiate collection
    const payment = await client.payments.collect({
      description: `Order ${orderId}`,
      amount,
      phoneNumber: phone,
      reference: orderId,
    });

    // 2. Store the payment reference in your database
    await db.orders.update(orderId, {
      paymentReference: payment.reference,
      paymentStatus: "PENDING",
    });

    // 3. Return reference to the frontend for status polling
    return { reference: payment.reference, status: "PENDING" };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { error: "Invalid payment details", fields: error.fields };
    }
    throw error;
  }
}
```

### Batch Disbursements

```typescript
async function payEmployees(payroll: Array<{ name: string; phone: string; amount: number }>) {
  const results = [];

  for (const employee of payroll) {
    try {
      const payout = await client.payments.disburse({
        description: `Salary - ${employee.name}`,
        amount: employee.amount,
        phoneNumber: employee.phone,
      });
      results.push({ name: employee.name, reference: payout.reference, status: "initiated" });
    } catch (error) {
      // A lost answer can still be a payout that went out: check it before paying again.
      results.push({ name: employee.name, error: String(error), status: "check first" });
    }
  }

  return results;
}
```

## Next Steps

- [Webhooks](./webhooks.md) -- receive real-time payment status updates
- [Invoices](./invoices.md) -- create invoices and record payments against them
- [Error Handling](./error-handling.md) -- handle payment errors gracefully
