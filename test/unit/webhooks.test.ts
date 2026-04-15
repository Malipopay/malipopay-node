import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { Webhooks } from "../../src/webhooks/index";
import { MalipopayError } from "../../src/errors";

const SECRET = "whsec_test_secret_123";

function sign(payload: string, secret: string): string {
  return (
    "sha256=" + createHmac("sha256", secret).update(payload).digest("hex")
  );
}

describe("Webhooks", () => {
  const webhooks = new Webhooks(SECRET);

  describe("verify", () => {
    it("should return true for valid signature", () => {
      const payload = '{"type":"payment.completed","data":{"reference":"PAY-123"}}';
      const signature = sign(payload, SECRET);
      expect(webhooks.verify(payload, signature)).toBe(true);
    });

    it("should return false for invalid signature", () => {
      const payload = '{"type":"payment.completed"}';
      const signature = sign(payload, "wrong-secret");
      expect(webhooks.verify(payload, signature)).toBe(false);
    });

    it("should handle signature without sha256= prefix", () => {
      const payload = '{"type":"payment.completed"}';
      const raw = createHmac("sha256", SECRET).update(payload).digest("hex");
      expect(webhooks.verify(payload, raw)).toBe(true);
    });

    it("should throw if no secret is available", () => {
      const noSecret = new Webhooks();
      expect(() => noSecret.verify("payload", "sig")).toThrow(
        "Webhook secret is required"
      );
    });

    it("should accept secret as method parameter", () => {
      const noSecret = new Webhooks();
      const payload = '{"type":"test"}';
      const signature = sign(payload, SECRET);
      expect(noSecret.verify(payload, signature, SECRET)).toBe(true);
    });
  });

  describe("constructEvent", () => {
    it("should parse valid webhook payload", () => {
      const payload = JSON.stringify({
        type: "payment.completed",
        data: { reference: "PAY-123", amount: 10000 },
        timestamp: "2026-04-12T10:00:00Z",
      });
      const signature = sign(payload, SECRET);
      const event = webhooks.constructEvent(payload, signature);

      expect(event.type).toBe("payment.completed");
      expect(event.data.reference).toBe("PAY-123");
      expect(event.data.amount).toBe(10000);
      expect(event.timestamp).toBe("2026-04-12T10:00:00Z");
    });

    it("should throw on invalid signature", () => {
      const payload = '{"type":"payment.completed"}';
      expect(() =>
        webhooks.constructEvent(payload, "invalid-sig")
      ).toThrow("signature verification failed");
    });

    it("should work with Buffer payload", () => {
      const payload = '{"type":"test","data":{},"timestamp":"2026-04-12T10:00:00Z"}';
      const signature = sign(payload, SECRET);
      const event = webhooks.constructEvent(Buffer.from(payload), signature);
      expect(event.type).toBe("test");
    });
  });

  describe("sign (static)", () => {
    it("should produce a valid signature", () => {
      const payload = '{"test":true}';
      const sig = Webhooks.sign(payload, SECRET);
      expect(sig).toMatch(/^sha256=[a-f0-9]{64}$/);
      expect(webhooks.verify(payload, sig)).toBe(true);
    });
  });
});
