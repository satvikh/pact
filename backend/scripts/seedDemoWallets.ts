import { z } from "zod";
import {
  createInitializeMintInstruction,
  getAccount,
  getMint,
  getAssociatedTokenAddressSync,
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { checkBudget, sendSetup, fundDemo } from "./devnet.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { env } from "../src/lib/env.js";
import { solanaConnection, assertDevnet } from "../src/modules/chain/solana.service.js";
import { upsertDemoBalance } from "../src/modules/chain/token.service.js";
import { listWallets } from "../src/modules/wallets/wallets.repo.js";

const DEMO_TOKEN_DECIMALS = 6;
const PLACEHOLDER_MINT = "DEMO_USDC_MOCK_MINT";

const argsSchema = z.object({
  amount: z.coerce
    .number()
    .min(0.000001)
    .max(env.MAX_DEMO_STAKE_AMOUNT)
    .refine((n) => Number(n.toFixed(6)) === n)
    .default(100),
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

  if (env.SOLANA_ENVIRONMENT !== "devnet") {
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
  writeFileSync(keypairPath, JSON.stringify(Array.from(keypair.secretKey)), { mode: 0o600, flag: "wx" });

  console.log(`Created devnet mint authority keypair at ${keypairPath}`);
  console.log(`Authority public key: ${keypair.publicKey.toBase58()}`);

  return keypair;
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

  writeFileSync(
    envPath,
    `${updatedLines.filter((line, index, all) => line !== "" || index < all.length - 1).join("\n")}\n`,
  );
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
  } catch {
    console.warn("Could not mirror SPL balance into Supabase demo_wallet_balances.");
  }
};

const main = async () => {
  await assertDevnet();
  assertDemoEnvironment();
  const { amount, skipDbMirror } = parseArgs();
  const mintOnly = process.argv.includes("--mint-only");
  const wallets = mintOnly ? [] : await listWallets();
  const payer = loadOrCreateServerKeypair();
  const fresh = env.SOLANA_DEMO_TOKEN_MINT === PLACEHOLDER_MINT ? Keypair.generate() : null;
  const mint = fresh?.publicKey ?? new PublicKey(env.SOLANA_DEMO_TOKEN_MINT);
  if (!fresh) {
    const info = await getMint(solanaConnection, mint);
    if (info.decimals !== DEMO_TOKEN_DECIMALS || !info.mintAuthority?.equals(payer.publicKey))
      throw Error("Expected a six-decimal disposable mint owned by this devnet payer");
  }
  const targetBaseUnits = toBaseUnits(amount);
  const plans = [];
  for (const wallet of wallets) {
    const owner = new PublicKey(wallet.public_key);
    const address = getAssociatedTokenAddressSync(mint, owner);
    const account = fresh
      ? null
      : await getAccount(solanaConnection, address).catch((error) => {
          if (error instanceof TokenAccountNotFoundError) return null;
          throw error;
        });
    plans.push({ owner, address, missing: !account, topUp: targetBaseUnits - (account?.amount ?? 0n) });
  }
  const { mintRent } = await checkBudget(payer.publicKey, {
    createMint: !!fresh,
    newAccounts: plans.filter((p) => p.missing).length,
    topUps: plans.filter((p) => p.topUp > 0n).length,
    transfers: 0,
  });
  if (fresh) {
    await sendSetup(
      new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: payer.publicKey,
          newAccountPubkey: mint,
          space: MINT_SIZE,
          lamports: mintRent,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMintInstruction(mint, DEMO_TOKEN_DECIMALS, payer.publicKey, null),
      ),
      payer,
      fresh,
    );
    if (!mintOnly)
      updateLocalEnvFile({
        SOLANA_DEMO_TOKEN_MINT: mint.toBase58(),
        SOLANA_SERVER_KEYPAIR_PATH: env.SOLANA_SERVER_KEYPAIR_PATH || ".devnet-server-keypair.json",
      });
  }
  console.log(`Mint: ${mint.toBase58()}`);
  for (const { owner, address, topUp } of plans) {
    if (topUp > 0n) await fundDemo(payer, mint, owner, topUp);
    const updatedAmount = fromBaseUnits((await getAccount(solanaConnection, address)).amount);
    if (!skipDbMirror) await mirrorBalanceToDatabase(owner.toBase58(), updatedAmount, mint.toBase58());
    console.log(`${owner.toBase58()} -> ${updatedAmount} ${env.TOKEN_SYMBOL}`);
  }
  console.log(`Done. Seeded ${plans.length} wallet(s).`);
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
