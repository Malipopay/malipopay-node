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

      switch (event.event) {
        case "payment.confirmed":
          // status is PARTIAL when only part of the amount has arrived.
          console.log("Paid:", event.reference, event.amount, event.status);
          break;
        case "payment.failed":
          console.log("Not paid:", event.reference, event.message);
          break;
        case "payment.refunded":
          console.log("Refunded:", event.reference, event.amount);
          break;
        case "payout.confirmed":
          console.log("Payout arrived:", event.reference, event.amount);
          break;
        case "payout.failed":
          console.log("Payout failed:", event.reference, event.message);
          break;
        default:
          console.log("Nothing to do for:", event.event);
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
