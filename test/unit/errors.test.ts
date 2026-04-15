import { describe, it, expect } from "vitest";
import {
  MalipopayError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ApiError,
  ConnectionError,
} from "../../src/errors";

describe("Errors", () => {
  it("MalipopayError has correct properties", () => {
    const err = new MalipopayError("test", 500, 1001, "detail");
    expect(err.message).toBe("test");
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe(1001);
    expect(err.details).toBe("detail");
    expect(err.name).toBe("MalipopayError");
    expect(err instanceof Error).toBe(true);
  });

  it("AuthenticationError defaults to 401", () => {
    const err = new AuthenticationError();
    expect(err.statusCode).toBe(401);
    expect(err.name).toBe("AuthenticationError");
    expect(err instanceof MalipopayError).toBe(true);
  });

  it("PermissionError defaults to 403", () => {
    const err = new PermissionError();
    expect(err.statusCode).toBe(403);
  });

  it("NotFoundError defaults to 404", () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
  });

  it("ValidationError supports field errors", () => {
    const err = new ValidationError("Invalid", {
      phoneNumber: "Required",
      amount: "Must be positive",
    });
    expect(err.statusCode).toBe(422);
    expect(err.fields?.phoneNumber).toBe("Required");
    expect(err.fields?.amount).toBe("Must be positive");
  });

  it("RateLimitError supports retryAfter", () => {
    const err = new RateLimitError("slow down", 60);
    expect(err.statusCode).toBe(429);
    expect(err.retryAfter).toBe(60);
  });

  it("ApiError carries status code", () => {
    const err = new ApiError("Server error", 502, 5002);
    expect(err.statusCode).toBe(502);
    expect(err.code).toBe(5002);
  });

  it("ConnectionError has no status code", () => {
    const err = new ConnectionError();
    expect(err.statusCode).toBeUndefined();
    expect(err.name).toBe("ConnectionError");
  });
});
