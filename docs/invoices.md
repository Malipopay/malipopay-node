# Invoices

Invoices let you bill customers for goods and services, track payment status, and maintain a complete billing history. Each invoice contains line items, optional tax calculations, and progresses through a clear lifecycle.

## Creating an Invoice

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const invoice = await client.invoices.create({
  customer: "64a1b2c3d4e5f6a7b8c9d0e1",  // Customer ID
  items: [
    {
      description: "Website Development",
      quantity: 1,
      unitPrice: 2000000,   // TZS 2,000,000
    },
    {
      description: "Hosting - 12 months",
      quantity: 12,
      unitPrice: 50000,     // TZS 50,000 per month
    },
  ],
  dueDate: "2024-03-15",
  currency: "TZS",
  notes: "Payment due within 30 days. Thank you for your business.",
});

console.log(invoice._id);       // "65b2c3d4..."
console.log(invoice.reference);  // "INV-0001"
console.log(invoice.subtotal);   // 2600000
console.log(invoice.tax);        // 0
console.log(invoice.total);      // 2600000
console.log(invoice.status);     // "DRAFT"
```

### Invoice Items

Each item requires:

| Field         | Type     | Description                                    |
| ------------- | -------- | ---------------------------------------------- |
| `description` | `string` | What the line item is for                      |
| `quantity`    | `number` | Number of units                                |
| `unitPrice`   | `number` | Price per unit in the invoice currency          |
| `amount`      | `number` | (Optional) Pre-calculated total for this item  |

If you omit `amount`, Malipopay calculates it as `quantity * unitPrice`.

### Tax Calculation

Set `taxRate` as a percentage to automatically calculate tax on the invoice:

```typescript
const invoice = await client.invoices.create({
  customer: "64a1b2c3d4e5f6a7b8c9d0e1",
  items: [
    { description: "Consulting Services", quantity: 10, unitPrice: 150000 },
  ],
  dueDate: "2024-04-01",
  currency: "TZS",
  taxRate: 18,  // 18% VAT
});

console.log(invoice.subtotal); // 1500000
console.log(invoice.tax);      // 270000   (18% of 1,500,000)
console.log(invoice.total);    // 1770000
```

## Invoice Statuses

Invoices progress through the following lifecycle:

```
DRAFT --> SENT --> PAID
  |                 ^
  |                 |
  v                 |
CANCELLED       (payment recorded)
  
SENT --> OVERDUE (past due date, unpaid)
```

| Status      | Meaning                                                |
| ----------- | ------------------------------------------------------ |
| `DRAFT`     | Newly created, not yet sent to the customer            |
| `SENT`      | Approved and sent to the customer, awaiting payment    |
| `PAID`      | Fully paid                                             |
| `OVERDUE`   | Past the due date and still unpaid                     |
| `CANCELLED` | Cancelled, no longer collectible                       |

## Approving a Draft Invoice

New invoices start in `DRAFT` status. Approve them to move to `SENT`:

```typescript
await client.invoices.approveDraft({
  invoiceId: "65b2c3d4...",
});
```

After approval, the invoice becomes active and counts toward your outstanding receivables.

## Recording Payments Against Invoices

When you receive payment (via Malipopay collection, bank transfer, cash, etc.), record it against the invoice:

```typescript
await client.invoices.recordPayment({
  invoiceId: "65b2c3d4...",
  amount: 1770000,           // Full payment amount
  reference: "MPP-abc123",   // Payment reference (optional)
  method: "MOBILE_MONEY",    // Payment method (optional)
});
```

### Partial Payments

You can record partial payments. The invoice remains in `SENT` status until the total amount is covered:

```typescript
// First partial payment
await client.invoices.recordPayment({
  invoiceId: "65b2c3d4...",
  amount: 1000000,
  reference: "MPP-first",
  method: "MOBILE_MONEY",
});

// Second payment - completes the invoice
await client.invoices.recordPayment({
  invoiceId: "65b2c3d4...",
  amount: 770000,
  reference: "MPP-second",
  method: "MOBILE_MONEY",
});
// Invoice status is now "PAID"
```

## Getting the Next Invoice Number

Malipopay auto-generates sequential invoice numbers. Fetch the next available number before creating an invoice if you need it for display purposes:

```typescript
const nextNo = await client.invoices.nextInvoiceNo();
console.log(nextNo); // "INV-0043"
```

## Listing and Retrieving Invoices

### List All Invoices

```typescript
const invoices = await client.invoices.list();
```

### List with Filters

```typescript
const overdueInvoices = await client.invoices.list({
  status: "OVERDUE",
  page: 1,
  limit: 20,
});
```

### Get by ID

```typescript
const invoice = await client.invoices.get("65b2c3d4...");
```

### Get by Invoice Number

```typescript
const invoice = await client.invoices.getByNumber("INV-0042");
```

## Updating an Invoice

You can update a draft invoice before it is approved:

```typescript
const updated = await client.invoices.update("65b2c3d4...", {
  items: [
    { description: "Website Development", quantity: 1, unitPrice: 2500000 },
    { description: "Hosting - 12 months", quantity: 12, unitPrice: 50000 },
    { description: "SSL Certificate", quantity: 1, unitPrice: 100000 },
  ],
  notes: "Updated scope. Payment due within 30 days.",
});
```

> **Note:** Only `DRAFT` invoices can be updated. Once an invoice is approved and sent, create a new one instead.

## Invoice Dashboard

Get a summary of your invoice metrics:

```typescript
const dashboard = await client.invoices.dashboard();
// Returns counts, totals by status, etc.
```

## Complete Invoice Workflow

Here is a full example from customer creation to payment recording:

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

// 1. Create or find the customer
const customer = await client.customers.create({
  firstname: "Baraka",
  lastname: "Enterprises",
  phoneNumber: "255222987654",
  email: "accounts@baraka.co.tz",
  type: "BUSINESS",
});

// 2. Create the invoice
const invoice = await client.invoices.create({
  customer: customer._id,
  items: [
    { description: "Office Supplies - Bulk Order", quantity: 50, unitPrice: 15000 },
    { description: "Delivery", quantity: 1, unitPrice: 25000 },
  ],
  dueDate: "2024-02-28",
  currency: "TZS",
  taxRate: 18,
});

// 3. Approve the draft
await client.invoices.approveDraft({ invoiceId: invoice._id });

// 4. Collect payment via mobile money
const payment = await client.payments.collect({
  description: `Invoice ${invoice.reference}`,
  amount: invoice.total,
  phoneNumber: customer.phoneNumber,
  reference: invoice.reference,
});

// 5. After webhook confirms payment, record it on the invoice
// (This would happen in your webhook handler)
await client.invoices.recordPayment({
  invoiceId: invoice._id,
  amount: invoice.total,
  reference: payment.reference,
  method: "MOBILE_MONEY",
});
```

## Next Steps

- [Customers](./customers.md) -- manage customer records
- [Payments](./payments.md) -- collect and disburse payments
- [Webhooks](./webhooks.md) -- get notified when invoice payments complete
