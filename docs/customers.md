# Customers

Customers represent the people or businesses you transact with. Creating a customer record before initiating payments or invoices gives you better tracking, reporting, and a cleaner audit trail.

## Creating a Customer

```typescript
import { Malipopay } from "malipopay";

const client = new Malipopay(process.env.MALIPOPAY_API_KEY!);

const customer = await client.customers.create({
  firstname: "Amina",
  lastname: "Mwakasege",
  phoneNumber: "255712345678",
  email: "amina@example.com",
  type: "INDIVIDUAL",       // "INDIVIDUAL" or "BUSINESS"
});

console.log(customer._id);          // "64a1b2c3d4e5..."
console.log(customer.phoneNumber);   // "255712345678"
```

### Required Fields

| Field         | Type     | Description                                    |
| ------------- | -------- | ---------------------------------------------- |
| `firstname`   | `string` | Customer's first name                          |
| `lastname`    | `string` | Customer's last name                           |
| `phoneNumber` | `string` | Phone number in international format (2557...) |

### Optional Fields

| Field     | Type                             | Description                          |
| --------- | -------------------------------- | ------------------------------------ |
| `email`   | `string`                         | Customer email address               |
| `type`    | `"INDIVIDUAL"` or `"BUSINESS"`   | Customer type (defaults to INDIVIDUAL) |
| `address` | `Record<string, unknown>`        | Free-form address object             |

### Business Customers

For business customers, use the `"BUSINESS"` type. The `firstname` and `lastname` fields can hold the business name split across both fields, or the contact person's name:

```typescript
const business = await client.customers.create({
  firstname: "Karibu",
  lastname: "Electronics Ltd",
  phoneNumber: "255222123456",
  email: "accounts@karibu.co.tz",
  type: "BUSINESS",
  address: {
    street: "Samora Avenue",
    city: "Dar es Salaam",
    region: "Dar es Salaam",
    country: "TZ",
  },
});
```

## Searching and Listing Customers

### List All Customers

```typescript
const customers = await client.customers.list();
```

### List with Pagination

```typescript
const page = await client.customers.list({
  page: 1,
  limit: 25,
});
```

### Search by Name, Phone, or Email

```typescript
const results = await client.customers.search({
  query: "Amina",  // Matches against name, phone, email
  page: 1,
  limit: 10,
});
```

## Looking Up a Specific Customer

The SDK provides three ways to fetch a single customer, depending on what identifier you have:

### By Internal ID

```typescript
const customer = await client.customers.get("64a1b2c3d4e5f6a7b8c9d0e1");
```

### By Customer Number

Each customer is assigned an auto-generated customer number by Malipopay:

```typescript
const customer = await client.customers.getByNumber("CUST-00042");
```

### By Phone Number

This is the most common lookup in payment flows -- find a customer by their phone number:

```typescript
const customer = await client.customers.getByPhone("255712345678");
```

This is useful when a payment comes in and you want to match it to an existing customer record.

## Customer Verification

Verify a customer's phone number. This checks whether the phone number is registered and active on the mobile money network:

```typescript
const verified = await client.customers.verify("255712345678");
console.log(verified); // Customer details if the number is registered
```

> **Use case:** Before initiating a large disbursement, verify the recipient's phone number to reduce failed payouts.

## Best Practices

### Create Customers Before Invoicing

Always create a customer record before creating an invoice. Invoices reference customers by their ID, so you need the customer to exist first:

```typescript
// 1. Create or look up the customer
let customer;
try {
  customer = await client.customers.getByPhone("255712345678");
} catch {
  customer = await client.customers.create({
    firstname: "Juma",
    lastname: "Bakari",
    phoneNumber: "255712345678",
  });
}

// 2. Create the invoice referencing the customer
const invoice = await client.invoices.create({
  customer: customer._id,
  items: [{ description: "Consulting - January", quantity: 1, unitPrice: 500000 }],
  dueDate: "2024-02-15",
  currency: "TZS",
});
```

### Normalize Phone Numbers

Always store and submit phone numbers in international format without the `+` prefix:

```typescript
function normalizePhone(phone: string): string {
  // Remove spaces, dashes, and parentheses
  let cleaned = phone.replace(/[\s\-()]/g, "");

  // Convert local format to international
  if (cleaned.startsWith("0")) {
    cleaned = "255" + cleaned.slice(1);
  }

  // Remove + prefix if present
  if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  }

  return cleaned;
}

// "0712 345 678" -> "255712345678"
// "+255712345678" -> "255712345678"
```

### Deduplicate by Phone Number

Before creating a new customer, check if one already exists with the same phone number:

```typescript
async function getOrCreateCustomer(
  client: Malipopay,
  data: { firstname: string; lastname: string; phoneNumber: string; email?: string }
) {
  try {
    return await client.customers.getByPhone(data.phoneNumber);
  } catch {
    return await client.customers.create(data);
  }
}
```

## Next Steps

- [Invoices](./invoices.md) -- create invoices for your customers
- [Payments](./payments.md) -- collect payments from customers
