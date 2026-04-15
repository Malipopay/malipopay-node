export class MalipopayError extends Error {
  public readonly statusCode?: number;
  public readonly code?: number;
  public readonly details?: string;

  constructor(
    message: string,
    statusCode?: number,
    code?: number,
    details?: string
  ) {
    super(message);
    this.name = "MalipopayError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class AuthenticationError extends MalipopayError {
  constructor(message = "Invalid API key") {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

export class PermissionError extends MalipopayError {
  constructor(message = "Insufficient permissions") {
    super(message, 403);
    this.name = "PermissionError";
  }
}

export class NotFoundError extends MalipopayError {
  constructor(message = "Resource not found") {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends MalipopayError {
  public readonly fields?: Record<string, string>;

  constructor(message: string, fields?: Record<string, string>) {
    super(message, 422);
    this.name = "ValidationError";
    this.fields = fields;
  }
}

export class RateLimitError extends MalipopayError {
  public readonly retryAfter?: number;

  constructor(message = "Rate limit exceeded", retryAfter?: number) {
    super(message, 429);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

export class ApiError extends MalipopayError {
  constructor(message: string, statusCode: number, code?: number) {
    super(message, statusCode, code);
    this.name = "ApiError";
  }
}

export class ConnectionError extends MalipopayError {
  constructor(message = "Connection failed") {
    super(message);
    this.name = "ConnectionError";
  }
}
