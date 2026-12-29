import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import bs58 from "bs58";
import { env } from "../../lib/env.js";
import { conflict } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";
import { getServerKeypair } from "../chain/chain.service.js";
import { findCircleWalletByCircleId } from "../chain/circle-wallet.service.js";
import { solanaConnection as rpc } from "../chain/solana.service.js";
import { keypairFromEncryptedPrivateKey } from "../chain/wallet.service.js";
import { findWalletByUserId } from "../wallets/wallets.repo.js";
import type { DbCommitment } from "./commitment.types.js";

export function checkRpc(error: { code: string; message: string } | null) {
  if (!error) return;
  if (error.code === "23505") throw conflict("Already submitted");
  if (error.code === "P0001") throw conflict(error.message);
  throw error;
}

type Journal = { signature: string; bytes: string; lastValidBlockHeight: number };

async function prepare(c: DbCommitment): Promise<Journal> {
  const user = await findWalletByUserId(c.creator_id);
  const circle = await findCircleWalletByCircleId(c.circle_id!);
  if (!circle || !user) throw new Error("Missing escrow wallet");
  const locking = c.pending === "lock";
  const payer = getServerKeypair();
  const authority = keypairFromEncryptedPrivateKey((locking ? user : circle).encrypted_private_key);
  const mint = new PublicKey(c.token_mint_address);
  const account = getAssociatedTokenAddressSync(mint, new PublicKey(user.public_key));
  const vault = getAssociatedTokenAddressSync(mint, new PublicKey(circle.public_key));
  if (vault.toBase58() !== circle.vault_token_account) throw new Error("Vault mismatch");
  const block = await rpc.getLatestBlockhash("finalized");
  const tx = new Transaction({ ...block, feePayer: payer.publicKey }).add(
    // Distinguish equal stakes made in the same block.
    new TransactionInstruction({
      keys: [],
      programId: new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"),
      data: Buffer.from(c.id + "/" + c.pending),
    }),
    createAssociatedTokenAccountIdempotentInstruction(
      payer.publicKey,
      locking ? vault : account,
      new PublicKey(locking ? circle.public_key : user.public_key),
      mint,
    ),
    createTransferCheckedInstruction(
      locking ? account : vault,
      mint,
      locking ? vault : account,
      authority.publicKey,
      BigInt(Math.round(Number(c.stake_amount) * 1e6)),
      6,
    ),
  );
  tx.sign(payer, authority);
  return {
    signature: bs58.encode(tx.signature!),
    bytes: tx.serialize().toString("base64"),
    lastValidBlockHeight: block.lastValidBlockHeight,
  };
}

async function transfer(pid: string) {
  const row = await supabase.from("commitments").select("*").eq("id", pid).single();
  if (row.error) throw row.error;
  const c = row.data as DbCommitment & { signed_tx: Journal | null };
  if (!c.pending) return;
  if (
    c.environment !== env.SOLANA_ENVIRONMENT ||
    c.token_mint_address !== env.SOLANA_DEMO_TOKEN_MINT ||
    c.escrow_mode !== "spl_token" ||
    env.ESCROW_MODE !== "spl_token"
  )
    throw new Error("Escrow configuration mismatch");

  let tx = c.signed_tx;
  if (!tx) {
    if (c.pending === "lock" && Date.parse(c.deadline) <= Date.now()) {
      // No signed bytes exist, so no worker can have broadcast this lock.
      const { error } = await supabase
        .from("commitments")
        .update({ status: "cancelled", pending: null })
        .eq("id", pid)
        .eq("pending", "lock")
        .is("signed_tx", null);
      if (error) throw error;
      return;
    }
    tx = await prepare(c);
    const saved = await supabase
      .from("commitments")
      .update({ signed_tx: tx })
      .eq("id", pid)
      .eq("pending", c.pending)
      .is("signed_tx", null)
      .select("id");
    if (saved.error) throw saved.error;
    if (!saved.data.length) return;
  }
  // Always query history before replaying. Never replace an ambiguous transfer.
  const height = await rpc.getBlockHeight("finalized");
  const [status] = (await rpc.getSignatureStatuses([tx.signature], { searchTransactionHistory: true }))
    .value;
  if (status?.confirmationStatus === "finalized" && !status.err) {
    checkRpc(
      (await supabase.rpc("pact_action", { pid, action: "finish", args: { signature: tx.signature } }))
        .error,
    );
  } else if (status?.confirmationStatus === "finalized" && status.err) {
    const failed =
      c.pending === "lock"
        ? { status: "cancelled", pending: null, signed_tx: null }
        : { signed_tx: null };
    const result = await supabase
      .from("commitments")
      .update(failed)
      .eq("id", pid)
      .eq("signed_tx->>signature", tx.signature);
    if (result.error) throw result.error;
  } else if (!status && height <= tx.lastValidBlockHeight) {
    await rpc.sendRawTransaction(Buffer.from(tx.bytes, "base64"), {
      skipPreflight: true,
      maxRetries: 3,
    });
  } else if (!status) {
    console.warn("Expired signature needs reconciliation", pid, tx.signature);
  }
}

export async function reconcile(pid: string) {
  try {
    await transfer(pid);
  } catch {
    console.warn("Escrow pending, will retry", pid);
  }
}

export async function advance(pid: string, action: string, actor?: string, args?: object) {
  checkRpc((await supabase.rpc("pact_action", { pid, action, actor, args })).error);
  if (env.ESCROW_MODE === "spl_token") await reconcile(pid);
}

export async function maintain() {
  const { data, error } = await supabase
    .from("commitments")
    .select("id")
    .or(
      "pending.not.is.null,and(status.eq.awaiting_proof,deadline.lte." +
        new Date().toISOString() +
        "),and(status.eq.awaiting_votes,deadline.lte." +
        new Date(Date.now() - 86400000).toISOString() +
        ")",
    );
  if (error) throw error;
  for (const { id } of data) {
    try {
      await advance(id, "tick");
    } catch {
      console.warn("Maintenance failed", id);
    }
  }
}
