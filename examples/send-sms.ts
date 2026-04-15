import { Malipopay } from "malipopay";

const client = new Malipopay("your-api-key");

async function main() {
  // Send a single SMS
  const result = await client.sms.send({
    sender: "MALIPOPAY",
    phoneNumber: "255712345678",
    message: "Your payment of TZS 10,000 has been received. Thank you!",
  });
  console.log("SMS sent:", result);

  // Send bulk SMS
  const bulk = await client.sms.sendBulk({
    sender: "MALIPOPAY",
    phoneNumber: ["255712345678", "255713456789", "255714567890"],
    message: "Special offer: Get 20% off this month!",
  });
  console.log("Bulk SMS sent:", bulk);
}

main().catch(console.error);
