import { Malipopay } from "malipopay";

const client = new Malipopay("your-api-key");

async function main() {
  // Disburse TZS 50,000 to a mobile money account
  const result = await client.payments.disburse({
    description: "Salary payment - March 2026",
    amount: 50000,
    phoneNumber: "255712345678",
  });

  console.log("Disbursement result:", result);
}

main().catch(console.error);
