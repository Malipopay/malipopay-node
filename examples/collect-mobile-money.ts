import { MaliPoPay } from "malipopay";

const client = new MaliPoPay("your-api-key", {
  environment: "uat", // use "production" for live
});

async function main() {
  // Collect TZS 10,000 via M-Pesa
  const payment = await client.payments.collect({
    description: "Order #1234",
    amount: 10000,
    phoneNumber: "255712345678",
  });

  console.log("Payment initiated:", payment);
  console.log("Reference:", payment.reference);

  // Verify payment status
  const status = await client.payments.verify(payment.reference);
  console.log("Payment status:", status);
}

main().catch(console.error);
