import { ZodError } from "zod";

export type ErrorResponse = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, "BAD_REQUEST", message, details);

export const unauthorized = (message = "Authentication required", details?: unknown) =>
  new AppError(401, "UNAUTHORIZED", message, details);

export const invalidPublicKey = (publicKey: string) =>
  badRequest("Malformed Solana public key", { publicKey });

export const conflict = (message: string, details?: unknown) =>
  new AppError(409, "CONFLICT", message, details);

export const forbidden = (message: string, details?: unknown) =>
  new AppError(403, "FORBIDDEN", message, details);

export const notFound = (message: string, details?: unknown) =>
  new AppError(404, "NOT_FOUND", message, details);

export const internal = (message = "Something went wrong", details?: unknown) =>
  new AppError(500, "INTERNAL_SERVER_ERROR", message, details);

export const schemaNotReady = (message: string, details?: unknown) =>
  new AppError(503, "SCHEMA_NOT_READY", message, details);

export const toErrorResponse = (
  error: unknown,
): { statusCode: number; body: ErrorResponse } => {
  if (typeof error === "object" && error && "code" in error && error.code === "PT409") {
    error = conflict("Reviewer demo capacity reached. Contact the demo owner.");
  }
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: error.flatten(),
        },
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    },
  };
};
