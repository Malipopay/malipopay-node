import { createHmac, timingSafeEqual } from "node:crypto";
import { MaliPoPayError } from "../errors";

export interface WebhookEvent {
  type: string;
  data: Record<string, unknown>;
  timestamp: string;
  reference?: string;
}

export type WebhookEventType =
  | "payment.initiated"
  | "payment.completed"
  | "payment.failed"
  | "payment.reversed"
  | "collection.completed"
  | "collection.failed"
  | "disbursement.completed"
  | "disbursement.failed"
  | "invoice.paid"
  | "invoice.overdue";

export class Webhooks {
  private readonly secret?: string;

  constructor(secret?: string) {
    this.secret = secret;
  }

  verify(payload: string | Buffer, signature: string, secret?: string): boolean {
    const key = secret || this.secret;
    if (!key) {
      throw new MaliPoPayError(
        "Webhook secret is required. Pass it to the MaliPoPay constructor or to this method."
      );
    }

    const expected = createHmac("sha256", key)
      .update(typeof payload === "string" ? payload : payload.toString("utf8"))
      .digest("hex");

    const sig = signature.startsWith("sha256=")
      ? signature.slice(7)
      : signature;

    try {
      return timingSafeEqual(
        Buffer.from(expected, "hex"),
        Buffer.from(sig, "hex")
      );
    } catch {
      return false;
    }
  }

  constructEvent(
    payload: string | Buffer,
    signature: string,
    secret?: string
  ): WebhookEvent {
    if (!this.verify(payload, signature, secret)) {
      throw new MaliPoPayError("Webhook signature verification failed");
    }

    const body =
      typeof payload === "string" ? payload : payload.toString("utf8");

    try {
      return JSON.parse(body) as WebhookEvent;
    } catch {
      throw new MaliPoPayError("Invalid webhook payload: not valid JSON");
    }
  }

  static sign(payload: string, secret: string): string {
    return (
      "sha256=" +
      createHmac("sha256", secret).update(payload).digest("hex")
    );
  }
}
