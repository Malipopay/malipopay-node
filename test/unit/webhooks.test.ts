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
      const payload = '{"event":"payment.confirmed","reference":"ML00001"}';
      const signature = sign(payload, SECRET);
      expect(webhooks.verify(payload, signature)).toBe(true);
    });

    it("should return false for invalid signature", () => {
      const payload = '{"event":"payment.confirmed"}';
      const signature = sign(payload, "wrong-secret");
      expect(webhooks.verify(payload, signature)).toBe(false);
    });

    it("should handle signature without sha256= prefix", () => {
      const payload = '{"event":"payment.confirmed"}';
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
    it("should throw on invalid signature", () => {
      const payload = '{"event":"payment.confirmed"}';
      expect(() =>
        webhooks.constructEvent(payload, "invalid-sig")
      ).toThrow("signature verification failed");
    });

    it("should work with Buffer payload", () => {
      const payload = '{"event":"payment.confirmed","reference":"ML00001"}';
      const signature = sign(payload, SECRET);
      const event = webhooks.constructEvent(Buffer.from(payload), signature);
      expect(event.reference).toBe("ML00001");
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
