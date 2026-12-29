import { setTimeout as delay } from "node:timers/promises";
import {
  ACCOUNT_SIZE,
  MINT_SIZE,
  createAssociatedTokenAccountIdempotentInstruction,
  createMintToCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { assertDevnet, solanaConnection as rpc } from "../src/modules/chain/solana.service.js";

// No priority fees in these transactions. Quote base fees for each signer count
// using unsigned messages only. Escrow signs with the payer and wallet authority.
export async function checkBudget(
  payer: PublicKey,
  plan: {
    createMint: boolean;
    newAccounts: number;
    topUps: number;
    transfers: number;
  },
) {
  await assertDevnet();
  const [reserve, mintRent, accountRent, balance, block] = await Promise.all([
    rpc.getMinimumBalanceForRentExemption(0),
    rpc.getMinimumBalanceForRentExemption(MINT_SIZE),
    rpc.getMinimumBalanceForRentExemption(ACCOUNT_SIZE),
    rpc.getBalance(payer, "confirmed"),
    rpc.getLatestBlockhash("confirmed"),
  ]);
  const other = Keypair.generate().publicKey;
  const quote = async (fromPubkey: PublicKey) => {
    const message = new Transaction({ ...block, feePayer: payer })
      .add(SystemProgram.transfer({ fromPubkey, toPubkey: other, lamports: 0 }))
      .compileMessage();
    const { value } = await rpc.getFeeForMessage(message, "confirmed");
    if (value === null) throw Error("Devnet fee quote unavailable");
    return value;
  };
  const [one, two] = await Promise.all([quote(payer), quote(other)]);
  const fees = one * plan.topUps + two * (Number(plan.createMint) + plan.transfers);
  const rent = plan.newAccounts * accountRent + (plan.createMint ? mintRent : 0);
  const required = rent + fees + reserve;
  console.log("Devnet budget in lamports", { balance, rent, fees, reserve, required });
  if (balance < required)
    throw Error(
      `Need ${required - balance} more devnet lamports for ${payer.toBase58()}. Use https://faucet.solana.com/`,
    );
  return { mintRent, required };
}

// Test setup only. Confirm over HTTP so runners without WebSockets can use it.
// Never build another transaction on timeout. Inspect the printed signature.
export async function sendSetup(tx: Transaction, payer: Keypair, ...signers: Keypair[]) {
  await assertDevnet();
  tx.feePayer = payer.publicKey;
  tx.recentBlockhash = (await rpc.getLatestBlockhash("confirmed")).blockhash;
  tx.sign(payer, ...signers);
  const signature = await rpc.sendRawTransaction(tx.serialize(), {
    preflightCommitment: "confirmed",
    maxRetries: 3,
  });
  console.log("Setup https://explorer.solana.com/tx/" + signature + "?cluster=devnet");
  for (let attempt = 0; attempt < 60; attempt++) {
    await delay(2000);
    const [s] = (await rpc.getSignatureStatuses([signature], { searchTransactionHistory: true })).value;
    if (s?.confirmationStatus !== "finalized") continue;
    if (s.err) throw Error("Devnet setup failed. Check " + signature);
    return signature;
  }
  throw Error("Devnet setup still pending. Check " + signature);
}

export async function fundDemo(payer: Keypair, mint: PublicKey, owner: PublicKey, amount: bigint) {
  const address = getAssociatedTokenAddressSync(mint, owner);
  return sendSetup(
    new Transaction().add(
      createAssociatedTokenAccountIdempotentInstruction(payer.publicKey, address, owner, mint),
      createMintToCheckedInstruction(mint, address, payer.publicKey, amount, 6),
    ),
    payer,
  );
}
