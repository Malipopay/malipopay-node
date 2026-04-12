import { MaliPoPay } from "malipopay";

const client = new MaliPoPay("your-api-key");

async function main() {
  // Create a customer
  const customer = await client.customers.create({
    phoneNumber: "255712345678",
    firstname: "John",
    lastname: "Doe",
    email: "john@example.com",
  });

  // Create an invoice
  const invoice = await client.invoices.create({
    customer: customer._id,
    items: [
      { description: "Web Development", quantity: 1, unitPrice: 500000 },
      { description: "Hosting (1 year)", quantity: 1, unitPrice: 120000 },
    ],
    dueDate: "2026-05-01",
    currency: "TZS",
    taxRate: 18,
    notes: "Payment due within 30 days",
  });

  console.log("Invoice created:", invoice.reference);
  console.log("Total:", invoice.total, invoice.currency);
}

main().catch(console.error);
