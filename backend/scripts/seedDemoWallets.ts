import { z } from "zod";
import {
  createMint,
  getAccount,
  getOrCreateAssociatedTokenAccount,
  mintTo,
} from "@solana/spl-token";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  type Commitment,
} from "@solana/web3.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { env } from "../src/lib/env.js";
import { solanaConnection,assertDevnet } from "../src/modules/chain/solana.service.js";
import { upsertDemoBalance } from "../src/modules/chain/token.service.js";
import { listWallets } from "../src/modules/wallets/wallets.repo.js";

const DEMO_TOKEN_DECIMALS = 6;
const PLACEHOLDER_MINT = "DEMO_USDC_MOCK_MINT";

const argsSchema = z.object({
  amount: z.coerce.number().positive().max(env.MAX_DEMO_STAKE_AMOUNT).default(100),
  skipDbMirror: z.boolean().default(false),
});

const parseArgs = () => {
  const amountArg = process.argv.find((arg) => arg.startsWith("--amount="));
  const skipDbMirror = process.argv.includes("--skip-db-mirror");

  return argsSchema.parse({
    amount: amountArg?.split("=")[1],
    skipDbMirror,
  });
};

const assertDemoEnvironment = () => {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo wallet funds in production.");
  }

  if (env.SOLANA_ENVIRONMENT !== "devnet" && env.SOLANA_ENVIRONMENT !== "localnet") {
    throw new Error(`Unsupported demo environment: ${env.SOLANA_ENVIRONMENT}`);
  }
};

const resolveKeypairPath = (): string => {
  return path.resolve(process.cwd(), env.SOLANA_SERVER_KEYPAIR_PATH || ".devnet-server-keypair.json");
};

const loadOrCreateServerKeypair = (): Keypair => {
  const keypairPath = resolveKeypairPath();

  if (existsSync(keypairPath)) {
    const rawKeypair = JSON.parse(readFileSync(keypairPath, "utf8")) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(rawKeypair));
  }

  const keypair = Keypair.generate();
  mkdirSync(path.dirname(keypairPath), { recursive: true });
  writeFileSync(keypairPath, JSON.stringify(Array.from(keypair.secretKey)),{mode:0o600,flag:"wx"});

  console.log(`Created devnet mint authority keypair at ${keypairPath}`);
  console.log(`Authority public key: ${keypair.publicKey.toBase58()}`);

  return keypair;
};

const confirmSignature = async (signature: string, commitment: Commitment = "confirmed") => {
  const latestBlockhash = await solanaConnection.getLatestBlockhash(commitment);
  await solanaConnection.confirmTransaction(
    {
      signature,
      ...latestBlockhash,
    },
    commitment,
  );
};

const ensurePayerHasSol = async (payer: Keypair) => {
  const balance = await solanaConnection.getBalance(payer.publicKey, "confirmed");
  if (balance >= LAMPORTS_PER_SOL) {
    return;
  }

  console.log(`Airdropping devnet SOL to mint authority ${payer.publicKey.toBase58()}...`);
  try {
    const signature = await solanaConnection.requestAirdrop(payer.publicKey, 2 * LAMPORTS_PER_SOL);
    await confirmSignature(signature);
  } catch (error) {
    throw new Error(
      [
        "Could not airdrop devnet SOL to the mint authority.",
        `Mint authority: ${payer.publicKey.toBase58()}`,
        "Fund that address with devnet SOL, then rerun npm run seed:wallets.",
        "Faucet: https://faucet.solana.com",
        error instanceof Error ? error.message : JSON.stringify(error),
      ].join("\n"),
    );
  }
};

const updateLocalEnvFile = (updates: Record<string, string>) => {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  const seenKeys = new Set<string>();
  const updatedLines = lines.map((line) => {
    const match = line.match(/^([A-Z0-9_]+)=/);
    if (!match) {
      return line;
    }

    const key = match[1];
    if (!(key in updates)) {
      return line;
    }

    seenKeys.add(key);
    return `${key}=${updates[key]}`;
  });

  for (const [key, value] of Object.entries(updates)) {
    if (!seenKeys.has(key)) {
      updatedLines.push(`${key}=${value}`);
    }
  }

  writeFileSync(envPath, `${updatedLines.filter((line, index, all) => line !== "" || index < all.length - 1).join("\n")}\n`);
};

const ensureDemoMint = async (payer: Keypair): Promise<PublicKey> => {
  if (env.SOLANA_DEMO_TOKEN_MINT !== PLACEHOLDER_MINT) {
    return new PublicKey(env.SOLANA_DEMO_TOKEN_MINT);
  }

  const mint = await createMint(
    solanaConnection,
    payer,
    payer.publicKey,
    null,
    DEMO_TOKEN_DECIMALS,
  );

  updateLocalEnvFile({
    SOLANA_DEMO_TOKEN_MINT: mint.toBase58(),
    SOLANA_SERVER_KEYPAIR_PATH: env.SOLANA_SERVER_KEYPAIR_PATH || ".devnet-server-keypair.json",
  });

  console.log(`Created devnet DEMO_USDC mint: ${mint.toBase58()}`);
  console.log("Updated backend/.env with the mint address.");

  return mint;
};

const toBaseUnits = (amount: number): bigint => {
  return BigInt(Math.round(amount * 10 ** DEMO_TOKEN_DECIMALS));
};

const fromBaseUnits = (amount: bigint): number => {
  return Number(amount) / 10 ** DEMO_TOKEN_DECIMALS;
};

const mirrorBalanceToDatabase = async (
  walletAddress: string,
  amount: number,
  mintAddress: string,
): Promise<void> => {
  try {
    await upsertDemoBalance({
      walletAddress,
      amount,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: mintAddress,
      environment: env.SOLANA_ENVIRONMENT,
    });
  } catch (error) {
    console.warn("Could not mirror SPL balance into Supabase demo_wallet_balances.");
    console.warn(error instanceof Error ? error.message : JSON.stringify(error, null, 2));
  }
};

const main = async () => {
  await assertDevnet();
  assertDemoEnvironment();
  const { amount, skipDbMirror } = parseArgs();
  const wallets = await listWallets();
  const payer = loadOrCreateServerKeypair();
  await ensurePayerHasSol(payer);
  const mint = await ensureDemoMint(payer);
  const targetBaseUnits = toBaseUnits(amount);

  console.log(
    `Seeding ${wallets.length} wallet(s) with at least ${amount} ${env.TOKEN_SYMBOL} on ${env.SOLANA_ENVIRONMENT}.`,
  );
  console.log(`Mint: ${mint.toBase58()}`);
  console.log(`Solscan: https://solscan.io/token/${mint.toBase58()}?cluster=devnet`);

  let fundedCount = 0;

  for (const wallet of wallets) {
    const owner = new PublicKey(wallet.public_key);
    const tokenAccount = await getOrCreateAssociatedTokenAccount(
      solanaConnection,
      payer,
      mint,
      owner,
    );
    const account = await getAccount(solanaConnection, tokenAccount.address);

    if (account.amount < targetBaseUnits) {
      await mintTo(
        solanaConnection,
        payer,
        mint,
        tokenAccount.address,
        payer.publicKey,
        targetBaseUnits - account.amount,
      );
    }

    const updatedAccount = await getAccount(solanaConnection, tokenAccount.address);
    const updatedAmount = fromBaseUnits(updatedAccount.amount);

    if (!skipDbMirror) {
      await mirrorBalanceToDatabase(wallet.public_key, updatedAmount, mint.toBase58());
    }

    fundedCount += 1;

    console.log(
      `${fundedCount}/${wallets.length} ${wallet.public_key} -> ${updatedAmount} ${env.TOKEN_SYMBOL}`,
    );
    console.log(`  token account: ${tokenAccount.address.toBase58()}`);
  }

  console.log(`Done. Seeded ${fundedCount} wallet(s).`);
};

try {
  await main();
} catch (error) {
  console.error("Could not seed demo wallets.");
  if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error(JSON.stringify(error, null, 2));
  }
  process.exit(1);
}
