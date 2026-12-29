import test from "node:test";
import assert from "node:assert/strict";
import { encryptSecretKey, decryptSecretKey } from "../src/modules/chain/wallet.service.js";
import { createCommitmentBodySchema } from "../src/modules/commitments/commitment.types.js";
import { randomUUID } from "node:crypto";

test("wallet encryption authenticates contents, uses fresh nonces and rejects legacy stubs", () => {
  const input = randomUUID();
  const secret = encryptSecretKey(input);
  assert.equal(decryptSecretKey(secret), input);
  assert.notEqual(secret, encryptSecretKey(input));
  const altered = Buffer.from(secret.slice(3), "base64");
  altered[altered.length - 1] ^= 1;
  assert.throws(() => decryptSecretKey("v1:" + altered.toString("base64")));
  assert.throws(() => decryptSecretKey("mvp_stub:" + input));
});

test("stake precision and mandatory locks", () => {
  const input = {
    title: "test",
    circleId: randomUUID(),
    stakeAmount: 1,
    deadline: new Date().toISOString(),
  };
  assert.ok(createCommitmentBodySchema.safeParse(input).success);
  assert.ok(!createCommitmentBodySchema.safeParse({ ...input, lockStake: false }).success);
  assert.ok(!createCommitmentBodySchema.safeParse({ ...input, stakeAmount: 0.0000001 }).success);
  assert.ok(createCommitmentBodySchema.safeParse({ ...input, stakeAmount: 0.000001 }).success);
});
