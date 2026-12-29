import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { z } from "zod";

import { env } from "../src/lib/env.js";
import { solanaConnection,assertDevnet } from "../src/modules/chain/solana.service.js";
import { keypairFromEncryptedPrivateKey } from "../src/modules/chain/wallet.service.js";
import { listWallets } from "../src/modules/wallets/wallets.repo.js";

const DEFAULT_SOURCE_WALLET = "9CKSz7fsPDhGJ2CZW6qFzgTd8ini9As41j8YLqUZmYrX";
const DEFAULT_AMOUNT_SOL = 0.1;

const argsSchema = z.object({
  from: z.string().trim().min(1).default(DEFAULT_SOURCE_WALLET),
  amountSol: z.coerce.number().positive().max(5).default(DEFAULT_AMOUNT_SOL),
  includeSource: z.boolean().default(false),
  yes: z.boolean().default(false),
});

const getArgValue = (name: string): string | undefined => {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  return arg?.split("=")[1];
};

const parseArgs = () =>
  argsSchema.parse({
    from: getArgValue("from"),
    amountSol: getArgValue("amount-sol"),
    includeSource: process.argv.includes("--include-source"),
    yes: process.argv.includes("--yes"),
  });

const assertDevnetOnly = () => {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to distribute devnet SOL in production.");
  }

  if (env.SOLANA_ENVIRONMENT !== "devnet") {
    throw new Error(`Refusing to distribute SOL outside devnet. Current environment: ${env.SOLANA_ENVIRONMENT}`);
  }

  if (!env.SOLANA_RPC_URL.includes("devnet")) {
    throw new Error(`Refusing to use a non-devnet RPC URL: ${env.SOLANA_RPC_URL}`);
  }
};

const findSourceKeypair = async (sourcePublicKey: string): Promise<Keypair> => {
  const wallets = await listWallets();
  const sourceWallet = wallets.find((wallet) => wallet.public_key === sourcePublicKey);

  if (!sourceWallet) {
    throw new Error(
      `Source wallet ${sourcePublicKey} is not a backend-managed wallet. Add it to wallets or use a managed wallet as --from.`,
    );
  }

  return keypairFromEncryptedPrivateKey(sourceWallet.encrypted_private_key);
};

const solscanAccount = (publicKey: string) =>
  `https://solscan.io/account/${publicKey}?cluster=devnet`;

const main = async () => {
  await assertDevnet();
  assertDevnetOnly();
  const args = parseArgs();
  const sourceKeypair = await findSourceKeypair(args.from);

  if (sourceKeypair.publicKey.toBase58() !== args.from) {
    throw new Error("Source wallet private key does not match the requested source public key.");
  }

  const wallets = await listWallets();
  const recipients = wallets.filter(
    (wallet) => args.includeSource || wallet.public_key !== args.from,
  );
  const lamportsPerRecipient = Math.round(args.amountSol * LAMPORTS_PER_SOL);
  const totalLamports = lamportsPerRecipient * recipients.length;
  const sourceBalance = await solanaConnection.getBalance(sourceKeypair.publicKey, "confirmed");
  const estimatedFeeBuffer = 20_000 * Math.max(recipients.length, 1);

  console.log(`Source: ${args.from}`);
  console.log(`Source Solscan: ${solscanAccount(args.from)}`);
  console.log(`Source balance: ${sourceBalance / LAMPORTS_PER_SOL} SOL`);
  console.log(`Recipients: ${recipients.length}`);
  console.log(`Amount per recipient: ${args.amountSol} SOL`);
  console.log(`Total to send: ${totalLamports / LAMPORTS_PER_SOL} SOL`);

  if (recipients.length === 0) {
    console.log("No recipients found.");
    return;
  }

  if (sourceBalance < totalLamports + estimatedFeeBuffer) {
    throw new Error(
      `Insufficient source balance. Need about ${(totalLamports + estimatedFeeBuffer) / LAMPORTS_PER_SOL} SOL including fees.`,
    );
  }

  if (!args.yes) {
    throw new Error("Dry run only. Re-run with --yes to send devnet SOL.");
  }

  let completed = 0;

  for (const recipient of recipients) {
    const recipientPublicKey = new PublicKey(recipient.public_key);
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: sourceKeypair.publicKey,
        toPubkey: recipientPublicKey,
        lamports: lamportsPerRecipient,
      }),
    );

    const signature = await sendAndConfirmTransaction(
      solanaConnection,
      transaction,
      [sourceKeypair],
      { commitment: "confirmed" },
    );

    completed += 1;

    console.log(
      `${completed}/${recipients.length} sent ${args.amountSol} SOL to ${recipient.public_key}`,
    );
    console.log(`  tx: https://solscan.io/tx/${signature}?cluster=devnet`);
  }

  const finalBalance = await solanaConnection.getBalance(sourceKeypair.publicKey, "confirmed");
  console.log(`Done. Source final balance: ${finalBalance / LAMPORTS_PER_SOL} SOL`);
};

try {
  await main();
} catch (error) {
  console.error("Could not distribute devnet SOL.");
  console.error(error instanceof Error ? error.message : JSON.stringify(error, null, 2));
  process.exit(1);
}
