import {
  createAssociatedTokenAccountInstruction,
  createMintToCheckedInstruction,
  getAccount,
  getAssociatedTokenAddress,
  TokenAccountNotFoundError,
  getMint,
} from "@solana/spl-token";
import { setTimeout as delay } from "node:timers/promises";
import { Transaction, Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { env } from "../../lib/env.js";
import { AppError, badRequest } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";
import { createCircleWalletRecord, updateCircleWalletVault } from "./circle-wallet.service.js";
import {
  assertDevnet,
  checkSolanaRpcHealth,
  parseSolanaPublicKey,
  solanaConnection,
} from "./solana.service.js";
import { findDemoBalance, type DemoBalanceRecord } from "./token.service.js";
import { generateSolanaWallet } from "./wallet.service.js";
import type {
  ChainConfig,
  ChainHealth,
  ChainService,
  CircleChainRecord,
  CreateCircleOnChainParams,
  TokenBalance,
} from "./chain.types.js";

const DEMO_TOKEN_DECIMALS = 6;
const PLACEHOLDER_MINT = "DEMO_USDC_MOCK_MINT";
const SOL_USD_PRICE = 150;

const config: ChainConfig = {
  environment: env.SOLANA_ENVIRONMENT,
  escrowMode: env.ESCROW_MODE,
  tokenSymbol: env.TOKEN_SYMBOL,
  tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
  rpcUrl: env.SOLANA_RPC_URL,
};

const toBalance = (record: DemoBalanceRecord, walletAddress: string): TokenBalance => ({
  walletAddress,
  amount: Number(record.amount),
  tokenSymbol: env.TOKEN_SYMBOL,
  tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
  environment: env.SOLANA_ENVIRONMENT,
  escrowMode: env.ESCROW_MODE,
});

const fromBaseUnits = (amount: bigint): number => Number(amount) / 10 ** DEMO_TOKEN_DECIMALS;

const getMintPublicKey = (): PublicKey => {
  if (env.SOLANA_DEMO_TOKEN_MINT === PLACEHOLDER_MINT) {
    throw badRequest("A real devnet SPL demo token mint is required for spl_token mode", {
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
    });
  }

  return new PublicKey(env.SOLANA_DEMO_TOKEN_MINT);
};

export const getServerKeypair = (): Keypair => {
  if (process.env.SOLANA_SERVER_KEYPAIR_JSON) {
    try {
      return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(process.env.SOLANA_SERVER_KEYPAIR_JSON)));
    } catch {
      throw new Error("Invalid devnet payer configuration");
    }
  }
  const keypairPath = path.resolve(
    process.cwd(),
    env.SOLANA_SERVER_KEYPAIR_PATH || ".devnet-server-keypair.json",
  );

  if (!existsSync(keypairPath)) {
    throw badRequest("Server keypair is required for spl_token mode", {
      keypairPath,
      hint: "Run npm run seed:wallets to create a local devnet mint authority keypair.",
    });
  }

  const rawKeypair = JSON.parse(readFileSync(keypairPath, "utf8")) as number[];
  return Keypair.fromSecretKey(Uint8Array.from(rawKeypair));
};

const isSplTokenMode = (): boolean => env.ESCROW_MODE === "spl_token";

const mockedCircleVaultAddress = (circleId: string): string => `mock-vault-${circleId}`;

// Only the authenticated user's server-created wallet can reach this path.
// The non-idempotent account creation and mint MUST stay atomic. A second
// transaction then fails before minting, even across workers or after a timeout.
const funding = new Map<string, Promise<{ amount: bigint }>>();
async function startReviewer(owner: PublicKey, address: PublicKey) {
  await assertDevnet();
  const payer = getServerKeypair();
  const mint = getMintPublicKey();
  const tx = new Transaction().add(
    createAssociatedTokenAccountInstruction(payer.publicKey, address, owner, mint),
    createMintToCheckedInstruction(mint, address, payer.publicKey, 100000000n, 6),
  );
  await solanaConnection
    .sendTransaction(tx, [payer], { preflightCommitment: "confirmed", maxRetries: 3 })
    .catch(() => undefined); // A competing request or a lost response can still mean success.
  for (let attempt = 0; attempt < 12; attempt++) {
    const account = await getAccount(solanaConnection, address).catch((error) => {
      if (error instanceof TokenAccountNotFoundError) return null;
      throw error;
    });
    if (account) return account;
    await delay(500);
  }
  throw new AppError(
    503,
    "DEMO_PENDING",
    "Demo tokens are pending. Refresh your balance in a few seconds.",
  );
}

export class DemoChainService implements ChainService {
  getConfig(): ChainConfig {
    return config;
  }

  async verifyCluster() {
    if (!isSplTokenMode()) return;
    await assertDevnet();
    const mint = await getMint(solanaConnection, getMintPublicKey());
    if (mint.decimals !== 6 || !mint.mintAuthority?.equals(getServerKeypair().publicKey)) {
      throw new Error("Expected a six-decimal demo mint owned by this server");
    }
  }

  async getHealth(): Promise<ChainHealth> {
    const rpcOk = isSplTokenMode() && (await checkSolanaRpcHealth());

    return {
      ok: env.ESCROW_MODE === "mocked" || rpcOk,
      mode: env.ESCROW_MODE,
      environment: env.SOLANA_ENVIRONMENT,
      rpcOk,
      details:
        env.ESCROW_MODE === "mocked" ? "Mocked escrow is active. Solana RPC is disabled." : undefined,
    };
  }

  async ensureUserTokenAccount(walletAddress: string): Promise<TokenBalance> {
    const owner = parseSolanaPublicKey(walletAddress);

    if (isSplTokenMode()) {
      const address = await getAssociatedTokenAddress(getMintPublicKey(), owner);
      const tokenAccount = await getAccount(solanaConnection, address).catch((error) => {
        if (error instanceof TokenAccountNotFoundError) {
          if (!env.PACT_REVIEWER_DEMO) return { amount: 0n };
          const pending = funding.get(walletAddress);
          if (pending) return pending;
          const started = startReviewer(owner, address).finally(() => funding.delete(walletAddress));
          funding.set(walletAddress, started);
          return started;
        }
        throw error;
      });

      return {
        walletAddress,
        amount: fromBaseUnits(tokenAccount.amount),
        tokenSymbol: env.TOKEN_SYMBOL,
        tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
        environment: env.SOLANA_ENVIRONMENT,
        escrowMode: env.ESCROW_MODE,
      };
    }

    const existing = await findDemoBalance(walletAddress);
    if (existing) {
      return toBalance(existing, walletAddress);
    }

    const { error } = await supabase.from("demo_wallet_balances").upsert(
      {
        wallet_address: walletAddress,
        amount: 100,
        token_symbol: env.TOKEN_SYMBOL,
        token_mint_address: env.SOLANA_DEMO_TOKEN_MINT,
        environment: env.SOLANA_ENVIRONMENT,
      },
      { onConflict: "wallet_address", ignoreDuplicates: true },
    );
    if (error) throw error;
    return toBalance((await findDemoBalance(walletAddress))!, walletAddress);
  }

  async getUserTokenBalance(walletAddress: string): Promise<TokenBalance> {
    return this.ensureUserTokenAccount(walletAddress);
  }

  async getUserSolBalance(walletAddress: string) {
    const owner = parseSolanaPublicKey(walletAddress);

    try {
      if (!isSplTokenMode() || env.PACT_REVIEWER_DEMO) throw new Error("No SOL valuation in demo mode");
      const lamports = await solanaConnection.getBalance(owner, "confirmed");
      const amount = lamports / LAMPORTS_PER_SOL;

      return {
        walletAddress,
        amount,
        usdPrice: SOL_USD_PRICE,
        usdValue: amount * SOL_USD_PRICE,
        environment: env.SOLANA_ENVIRONMENT,
      };
    } catch {
      return {
        walletAddress,
        amount: null,
        usdPrice: SOL_USD_PRICE,
        usdValue: null,
        environment: env.SOLANA_ENVIRONMENT,
      };
    }
  }

  async createCircleRecord(params: CreateCircleOnChainParams): Promise<CircleChainRecord> {
    const generatedWallet = generateSolanaWallet();
    const circleWallet = await createCircleWalletRecord({
      circleId: params.circleId,
      publicKey: generatedWallet.publicKey,
      encryptedPrivateKey: generatedWallet.encryptedPrivateKey,
      environment: env.SOLANA_ENVIRONMENT,
    });

    if (!isSplTokenMode()) {
      const vaultAddress = mockedCircleVaultAddress(params.circleId);
      await updateCircleWalletVault(params.circleId, vaultAddress);

      return {
        circleId: params.circleId,
        circleAddress: circleWallet.public_key,
        vaultAddress,
        environment: env.SOLANA_ENVIRONMENT,
        mode: env.ESCROW_MODE,
      };
    }

    // Derive the address now. Pay ATA rent only inside a funded stake transaction.
    const vaultTokenAccount = await getAssociatedTokenAddress(
      getMintPublicKey(),
      parseSolanaPublicKey(circleWallet.public_key),
    );
    await updateCircleWalletVault(params.circleId, vaultTokenAccount.toBase58());

    return {
      circleId: params.circleId,
      circleAddress: circleWallet.public_key,
      vaultAddress: vaultTokenAccount.toBase58(),
      environment: env.SOLANA_ENVIRONMENT,
      mode: env.ESCROW_MODE,
    };
  }
}

export const chainService = new DemoChainService();
