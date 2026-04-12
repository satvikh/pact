import assert from "node:assert/strict";
import test from "node:test";

import { AppError } from "../src/lib/errors.js";
import { extractBearerToken } from "../src/modules/auth/auth.verifier.js";

test("extractBearerToken rejects missing and malformed headers", () => {
  assert.throws(
    () => extractBearerToken(),
    (error) => error instanceof AppError && error.statusCode === 401,
  );
  assert.throws(
    () => extractBearerToken("Basic abc123"),
    (error) => error instanceof AppError && error.statusCode === 401,
  );
});

test("extractBearerToken returns the bearer token payload", () => {
  assert.equal(extractBearerToken("Bearer test-token"), "test-token");
});
