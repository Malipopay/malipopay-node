import http from "node:http";
import { Malipopay } from "malipopay";

const client = new Malipopay("your-api-key", {
  webhookSecret: "whsec_your_webhook_secret",
});

const server = http.createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/webhooks/malipopay") {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk as Buffer);
    }
    const rawBody = Buffer.concat(chunks);
    const signature = req.headers["x-malipopay-signature"] as string;

    try {
      const event = client.webhooks.constructEvent(rawBody, signature);

      switch (event.type) {
        case "payment.completed":
          console.log("Payment completed:", event.data.reference);
          // Update your order status, send confirmation, etc.
          break;
        case "payment.failed":
          console.log("Payment failed:", event.data.reference);
          break;
        case "disbursement.completed":
          console.log("Disbursement sent:", event.data.reference);
          break;
        default:
          console.log("Unhandled event:", event.type);
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));
    } catch (err) {
      console.error("Webhook error:", err);
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid signature" }));
    }
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(3000, () => {
  console.log("Webhook server listening on port 3000");
});
