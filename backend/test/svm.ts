import { FailedTransactionMetadata, LiteSVM } from "litesvm";
import { createMint, createAssociatedTokenAccount, mintTo, getAccount } from "@solana/spl-token";
import { Keypair, PublicKey, Transaction } from "@solana/web3.js";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import bs58 from "bs58";
import assert from "node:assert/strict";
import { env } from "../src/lib/env.js";
import { solanaConnection as rpc } from "../src/modules/chain/solana.service.js";

// Run actual SPL instructions in memory. Simulate a lost acknowledgement
// after execution, before the API can record a finalized receipt.
export async function setupSvm() {
  const svm = new LiteSVM();
  const payer = Keypair.generate();
  svm.airdrop(payer.publicKey, 5000000000n);
  let broadcasts = 0;
  function send(tx: Transaction) {
    const result = svm.sendTransaction(tx);
    if (result instanceof FailedTransactionMetadata) throw Error(result.toString());
    return bs58.encode(tx.signature!);
  }
  Object.assign(rpc, {
    getGenesisHash: async () => "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
    getBalance: async () => 0,
    getMinimumBalanceForRentExemption: async (size: number) =>
      Number(svm.minimumBalanceForRentExemption(BigInt(size))),
    getBlockHeight: async () => 1,
    getLatestBlockhash: async () => ({ blockhash: svm.latestBlockhash(), lastValidBlockHeight: 150 }),
    getAccountInfo: async (key: PublicKey) => {
      const a = svm.getAccount(key);
      return a ? { ...a, data: Buffer.from(a.data) } : null;
    },
    sendTransaction: async (tx: Transaction, signers: Keypair[]) => {
      tx.recentBlockhash = svm.latestBlockhash();
      tx.feePayer = signers[0].publicKey;
      tx.sign(...signers);
      return send(tx);
    },
    confirmTransaction: async () => ({ value: { err: null } }),
    sendRawTransaction: async (bytes: Buffer) => {
      broadcasts++;
      const sig = send(Transaction.from(bytes));
      if (broadcasts === 2) throw Error("Lost RPC response");
      return sig;
    },
    getSignatureStatuses: async (signatures: string[]) => ({
      value: signatures.map((s) =>
        svm.getTransaction(bs58.decode(s)) ? { confirmationStatus: "finalized", err: null } : null,
      ),
    }),
  });
  const dir = mkdtempSync(tmpdir() + "/pact-");
  const file = dir + "/payer.json";
  writeFileSync(file, JSON.stringify([...payer.secretKey]), { mode: 0o600 });
  const mint = await createMint(rpc, payer, payer.publicKey, null, 6);
  Object.assign(env, {
    SOLANA_SERVER_KEYPAIR_PATH: file,
    ESCROW_MODE: "spl_token",
    SOLANA_DEMO_TOKEN_MINT: mint.toBase58(),
  });
  Object.assign((await import("../src/modules/chain/chain.service.js")).chainService.getConfig(), {
    escrowMode: "spl_token",
    tokenMintAddress: mint.toBase58(),
  });
  return {
    close() {
      unlinkSync(file);
      rmdirSync(dir);
    },
    async fund(address: string) {
      const account = await createAssociatedTokenAccount(rpc, payer, mint, new PublicKey(address));
      await mintTo(rpc, payer, mint, account, payer, 100000000n);
    },
    async check(vault: string) {
      assert.equal((await getAccount(rpc, new PublicKey(vault))).amount, 30000000n);
      assert.equal(broadcasts, 9);
    },
  };
}
