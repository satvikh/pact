import assert from "node:assert/strict";
import test from "node:test";
import { Keypair, type Message } from "@solana/web3.js";
import { checkBudget } from "../scripts/devnet.js";
import { solanaConnection as rpc } from "../src/modules/chain/solana.service.js";

test("devnet funding checks rent, account reserve and fees down to one lamport", async (t) => {
  const payer = Keypair.generate().publicKey;
  let available = 2484300;
  t.mock.method(rpc, "getGenesisHash", async () => "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG");
  t.mock.method(rpc, "getMinimumBalanceForRentExemption", async (bytes: number) => (128 + bytes) * 2575);
  t.mock.method(rpc, "getBalance", async () => available);
  t.mock.method(rpc, "getLatestBlockhash", async () => ({
    blockhash: payer.toBase58(),
    lastValidBlockHeight: 1,
  }));
  t.mock.method(rpc, "getFeeForMessage", async (message: Message) => ({
    value: message.header.numRequiredSignatures * 5000,
  }));
  const plan = { createMint: true, newAccounts: 2, topUps: 1, transfers: 9 };
  assert.equal((await checkBudget(payer, plan)).required, available);
  available--;
  await assert.rejects(checkBudget(payer, plan), /Need 1 more devnet lamports/);
  const existing = { createMint: false, newAccounts: 0, topUps: 1, transfers: 0 };
  assert.equal((await checkBudget(payer, existing)).required, 334600);
});

test("reject an unexpected network before any funding operation", async (t) => {
  t.mock.method(rpc, "getGenesisHash", async () => "unexpected-network");
  await assert.rejects(
    checkBudget(Keypair.generate().publicKey, {
      createMint: true,
      newAccounts: 2,
      topUps: 1,
      transfers: 9,
    }),
    /Expected Solana devnet/,
  );
});
