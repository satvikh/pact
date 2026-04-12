import assert from "node:assert/strict";
import test from "node:test";

import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";

import { AppError } from "../src/lib/errors.js";
import { extractBearerToken, verifyAuth0AccessToken } from "../src/modules/auth/auth.verifier.js";

const issuer = "https://tenant.example.auth0.com/";
const audience = "https://api.pact.test";

const signToken = async (options?: {
  issuer?: string;
  audience?: string;
  expiresIn?: string;
  expiresAtEpochSeconds?: number;
  issuedAtOffsetSeconds?: number;
}) => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const expiresAt =
    options?.expiresAtEpochSeconds ??
    Math.floor(Date.now() / 1000) + 5 * 60;
  const jwk = await exportJWK(publicKey);
  const token = await new SignJWT({ sub: "auth0|user_123", email: "test@example.com" })
    .setProtectedHeader({ alg: "RS256", kid: "test-key" })
    .setIssuer(options?.issuer ?? issuer)
    .setAudience(options?.audience ?? audience)
    .setIssuedAt(
      Math.floor(Date.now() / 1000) + (options?.issuedAtOffsetSeconds ?? 0),
    )
    .setExpirationTime(options?.expiresIn ?? expiresAt)
    .sign(privateKey);

  return {
    token,
    keySet: createLocalJWKSet({
      keys: [{ ...jwk, kid: "test-key", alg: "RS256", use: "sig" }],
    }),
  };
};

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

test("verifyAuth0AccessToken validates issuer, audience, and expiration", async () => {
  const valid = await signToken();
  const claims = await verifyAuth0AccessToken(valid.token, {
    issuer,
    audience,
    keySet: valid.keySet,
  });
  assert.equal(claims.sub, "auth0|user_123");

  const wrongIssuer = await signToken({ issuer: "https://wrong.example.com/" });
  await assert.rejects(
    verifyAuth0AccessToken(wrongIssuer.token, {
      issuer,
      audience,
      keySet: wrongIssuer.keySet,
    }),
    (error) => error instanceof AppError && error.statusCode === 401,
  );

  const wrongAudience = await signToken({ audience: "https://other-api" });
  await assert.rejects(
    verifyAuth0AccessToken(wrongAudience.token, {
      issuer,
      audience,
      keySet: wrongAudience.keySet,
    }),
    (error) => error instanceof AppError && error.statusCode === 401,
  );

  const expired = await signToken({
    expiresAtEpochSeconds: Math.floor(Date.now() / 1000) - 30,
    issuedAtOffsetSeconds: -120,
  });
  await assert.rejects(
    verifyAuth0AccessToken(expired.token, {
      issuer,
      audience,
      keySet: expired.keySet,
    }),
    (error) => error instanceof AppError && error.statusCode === 401,
  );
});
