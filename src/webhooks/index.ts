import { createHmac, timingSafeEqual } from "node:crypto";
import { MalipopayError } from "../errors";

/** The events Malipopay sends. */
export type WebhookEventType =
  | "payment.confirmed"
  | "payment.failed"
  | "payment.refunded"
  | "payout.approved"
  | "payout.confirmed"
  | "payout.failed"
  | "deposit.received"
  | "invoice.created"
  | "invoice.updated"
  | "invoice.paid"
  | "invoice.cancelled"
  | "sms.delivered"
  | "sms.failed";

export interface WebhookCustomer {
  firstname?: string;
  lastname?: string;
  phoneNumber?: string;
  email?: string;
  mno?: string;
  [field: string]: unknown;
}

/** One message from Malipopay. Every field is at the top level. */
export interface WebhookEvent {
  /** What happened. A name this version does not know is handed to you as it came. */
  event: WebhookEventType | (string & {});
  /** Malipopay's reference for the payment. */
  reference: string;
  /** Your own reference, when you sent one. */
  customerReference?: string | null;
  /** The payment's status, such as SUCCESSFUL, PARTIAL, FAILED or REFUNDED. */
  status: string;
  /**
   * What has been paid so far, or what was sent or refunded. 0 when nothing was.
   * Compare it with what the order costs: payment.confirmed also comes for a part payment.
   */
  amount: number;
  /** The kind of payment, such as CHARGE or PAYOUT. What happened is in `event`. */
  type: string;
  merchantAccountId: string;
  customer?: WebhookCustomer | null;
  transactionId?: string;
  /** When the message was made: yyyymmddHHMMss. */
  timestamp: string;
  /** Collection, Disbursement, Invoicing or Bulk SMS. */
  service: string;
  /** One sentence you can show to a person. */
  message: string;
  /** The outcome as a number, the same for every network. */
  code: number;
  /** Money in only: CARD, MOBILE, BANK, or MIXED. */
  channel?: string;
  collections?: Array<{ channel: string; amount: number; provider?: string | null; [field: string]: unknown }>;
  invoice?: Record<string, unknown>;
  deposit?: Record<string, unknown>;
  /** An older signature. Use the X-Malipopay-Signature header. */
  payloadSignature?: string;
}

export class Webhooks {
  private readonly secret?: string;

  constructor(secret?: string) {
    this.secret = secret;
  }

  verify(payload: string | Buffer, signature: string, secret?: string): boolean {
    const key = secret || this.secret;
    if (!key) {
      throw new MalipopayError(
        "Webhook secret is required. Pass it to the Malipopay constructor or to this method."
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
      throw new MalipopayError("Webhook signature verification failed");
    }

    const body =
      typeof payload === "string" ? payload : payload.toString("utf8");

    try {
      return JSON.parse(body) as WebhookEvent;
    } catch {
      throw new MalipopayError("Invalid webhook payload: not valid JSON");
    }
  }

  static sign(payload: string, secret: string): string {
    return (
      "sha256=" +
      createHmac("sha256", secret).update(payload).digest("hex")
    );
  }
}
