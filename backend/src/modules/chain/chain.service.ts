import {
  getAccount,
  getAssociatedTokenAddress,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  transfer,
} from "@solana/spl-token";
import { Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { env } from "../../lib/env.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { findWalletByPublicKey } from "../wallets/wallets.repo.js";
import {
  createDemoEscrow,
  findDemoEscrowById,
  updateDemoEscrowStatus,
  type DemoEscrowRecord,
} from "./escrow.service.js";
import {
  createCircleWalletRecord,
  findCircleWalletByCircleId,
  updateCircleWalletVault,
  type CircleWalletRecord,
} from "./circle-wallet.service.js";
import {
  checkSolanaRpcHealth,
  parseSolanaPublicKey,
  solanaConnection,
} from "./solana.service.js";
import { findDemoBalance, upsertDemoBalance, type DemoBalanceRecord } from "./token.service.js";
import {
  generateSolanaWallet,
  keypairFromEncryptedPrivateKey,
} from "./wallet.service.js";
import type {
  ChainConfig,
  ChainHealth,
  ChainService,
  CircleChainRecord,
  CreateCircleOnChainParams,
  EscrowActionParams,
  EscrowStatus,
  LockStakeParams,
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

const toEscrowStatus = (record: DemoEscrowRecord): EscrowStatus => ({
  reference: record.id,
  commitmentId: record.commitment_id,
  circleId: record.circle_id,
  status: record.status,
  amount: Number(record.amount),
  tokenSymbol: env.TOKEN_SYMBOL,
  tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
  environment: env.SOLANA_ENVIRONMENT,
  mode: env.ESCROW_MODE,
  walletAddress: record.wallet_address,
});

const toBaseUnits = (amount: number): bigint =>
  BigInt(Math.round(amount * 10 ** DEMO_TOKEN_DECIMALS));

const fromBaseUnits = (amount: bigint): number =>
  Number(amount) / 10 ** DEMO_TOKEN_DECIMALS;

const getMintPublicKey = (): PublicKey => {
  if (env.SOLANA_DEMO_TOKEN_MINT === PLACEHOLDER_MINT) {
    throw badRequest("A real devnet SPL demo token mint is required for spl_token mode", {
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
    });
  }

  return new PublicKey(env.SOLANA_DEMO_TOKEN_MINT);
};

const getServerKeypair = (): Keypair => {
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

const mockedCircleVaultAddress = (circleId: string): string =>
  `mock-vault-${circleId}`;

export class DemoChainService implements ChainService {
  getConfig(): ChainConfig {
    return config;
  }

  async getHealth(): Promise<ChainHealth> {
    const rpcOk = await checkSolanaRpcHealth();

    return {
      ok: env.ESCROW_MODE === "mocked" || rpcOk,
      mode: env.ESCROW_MODE,
      environment: env.SOLANA_ENVIRONMENT,
      rpcOk,
      details:
        env.ESCROW_MODE === "mocked"
          ? "Mocked escrow is active; RPC is informational for wallet validation."
          : undefined,
    };
  }

  async ensureUserTokenAccount(walletAddress: string): Promise<TokenBalance> {
    const owner = parseSolanaPublicKey(walletAddress);

    if (isSplTokenMode()) {
      const payer = getServerKeypair();
      const mint = getMintPublicKey();
      const tokenAccount = await getOrCreateAssociatedTokenAccount(
        solanaConnection,
        payer,
        mint,
        owner,
      );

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

    const created = await upsertDemoBalance({
      walletAddress,
      amount: 0,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });

    return toBalance(created, walletAddress);
  }

  async getUserTokenBalance(walletAddress: string): Promise<TokenBalance> {
    return this.ensureUserTokenAccount(walletAddress);
  }

  async getUserSolBalance(walletAddress: string) {
    const owner = parseSolanaPublicKey(walletAddress);

    try {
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

  async fundDemoWallet(walletAddress: string, amount: number): Promise<TokenBalance> {
    if (amount <= 0 || amount > env.MAX_DEMO_STAKE_AMOUNT) {
      throw badRequest("Demo funding amount must be between 0 and the demo cap", {
        max: env.MAX_DEMO_STAKE_AMOUNT,
      });
    }

    if (isSplTokenMode()) {
      const payer = getServerKeypair();
      const mint = getMintPublicKey();
      const owner = parseSolanaPublicKey(walletAddress);
      const tokenAccount = await getOrCreateAssociatedTokenAccount(
        solanaConnection,
        payer,
        mint,
        owner,
      );
      const targetAmount = toBaseUnits(amount);

      if (tokenAccount.amount < targetAmount) {
        await mintTo(
          solanaConnection,
          payer,
          mint,
          tokenAccount.address,
          payer.publicKey,
          targetAmount - tokenAccount.amount,
        );
      }

      const updatedAccount = await getAccount(solanaConnection, tokenAccount.address);
      const updatedAmount = fromBaseUnits(updatedAccount.amount);

      await upsertDemoBalance({
        walletAddress,
        amount: updatedAmount,
        tokenSymbol: env.TOKEN_SYMBOL,
        tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
        environment: env.SOLANA_ENVIRONMENT,
      });

      return {
        walletAddress,
        amount: updatedAmount,
        tokenSymbol: env.TOKEN_SYMBOL,
        tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
        environment: env.SOLANA_ENVIRONMENT,
        escrowMode: env.ESCROW_MODE,
      };
    }

    const current = await this.ensureUserTokenAccount(walletAddress);
    if (current.amount >= amount) {
      return current;
    }

    const funded = await upsertDemoBalance({
      walletAddress,
      amount,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });

    return toBalance(funded, walletAddress);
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

    parseSolanaPublicKey(params.creatorWalletAddress);
    const payer = getServerKeypair();
    const mint = getMintPublicKey();
    const circleOwner = parseSolanaPublicKey(circleWallet.public_key);
    const vaultTokenAccount = await getOrCreateAssociatedTokenAccount(
      solanaConnection,
      payer,
      mint,
      circleOwner,
    );
    await updateCircleWalletVault(params.circleId, vaultTokenAccount.address.toBase58());

    return {
      circleId: params.circleId,
      circleAddress: circleWallet.public_key,
      vaultAddress: vaultTokenAccount.address.toBase58(),
      environment: env.SOLANA_ENVIRONMENT,
      mode: env.ESCROW_MODE,
    };
  }

  async lockStake(params: LockStakeParams): Promise<EscrowStatus> {
    if (isSplTokenMode()) {
      return this.lockSplTokenStake(params);
    }

    const current = await this.ensureUserTokenAccount(params.walletAddress);

    if (params.amount <= 0 || params.amount > env.MAX_DEMO_STAKE_AMOUNT) {
      throw badRequest("Stake amount must be between 0 and the demo cap", {
        max: env.MAX_DEMO_STAKE_AMOUNT,
      });
    }

    if (current.amount < params.amount) {
      throw conflict("Insufficient demo stablecoin balance", {
        walletAddress: params.walletAddress,
        available: current.amount,
        required: params.amount,
      });
    }

    await upsertDemoBalance({
      walletAddress: params.walletAddress,
      amount: current.amount - params.amount,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });

    const escrow = await createDemoEscrow({
      commitmentId: params.commitmentId,
      circleId: params.circleId,
      walletAddress: params.walletAddress,
      amount: params.amount,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
      mode: env.ESCROW_MODE,
    });

    return toEscrowStatus(escrow);
  }

  async releaseStake(params: EscrowActionParams): Promise<EscrowStatus> {
    const escrow = await this.requireEscrow(params.escrowReference, params.commitmentId);

    if (escrow.status === "released") {
      return toEscrowStatus(escrow);
    }

    if (escrow.status === "forfeited") {
      throw conflict("Escrow was already forfeited", {
        escrowReference: params.escrowReference,
      });
    }

    if (isSplTokenMode()) {
      await this.releaseSplTokenStake(escrow);
      return toEscrowStatus(await updateDemoEscrowStatus(escrow.id, "released"));
    }

    const balance = await this.ensureUserTokenAccount(escrow.wallet_address);
    await upsertDemoBalance({
      walletAddress: escrow.wallet_address,
      amount: balance.amount + Number(escrow.amount),
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });

    return toEscrowStatus(await updateDemoEscrowStatus(escrow.id, "released"));
  }

  async forfeitStake(params: EscrowActionParams): Promise<EscrowStatus> {
    const escrow = await this.requireEscrow(params.escrowReference, params.commitmentId);

    if (escrow.status === "forfeited") {
      return toEscrowStatus(escrow);
    }

    if (escrow.status === "released") {
      throw conflict("Escrow was already released", {
        escrowReference: params.escrowReference,
      });
    }

    if (isSplTokenMode()) {
      return toEscrowStatus(await updateDemoEscrowStatus(escrow.id, "forfeited"));
    }

    return toEscrowStatus(await updateDemoEscrowStatus(escrow.id, "forfeited"));
  }

  async getEscrowStatus(reference: string): Promise<EscrowStatus | null> {
    const escrow = await findDemoEscrowById(reference);
    return escrow ? toEscrowStatus(escrow) : null;
  }

  private async requireEscrow(
    reference: string,
    commitmentId: string,
  ): Promise<DemoEscrowRecord> {
    const escrow = await findDemoEscrowById(reference);

    if (!escrow || escrow.commitment_id !== commitmentId) {
      throw notFound("Escrow reference not found", { reference, commitmentId });
    }

    return escrow;
  }

  private async lockSplTokenStake(params: LockStakeParams): Promise<EscrowStatus> {
    if (params.amount <= 0 || params.amount > env.MAX_DEMO_STAKE_AMOUNT) {
      throw badRequest("Stake amount must be between 0 and the demo cap", {
        max: env.MAX_DEMO_STAKE_AMOUNT,
      });
    }

    const wallet = await findWalletByPublicKey(params.walletAddress);
    if (!wallet) {
      throw notFound("Wallet private key not found for SPL token stake lock", {
        walletAddress: params.walletAddress,
      });
    }

    const payer = getServerKeypair();
    const creator = keypairFromEncryptedPrivateKey(wallet.encrypted_private_key);
    const mint = getMintPublicKey();
    const owner = parseSolanaPublicKey(params.walletAddress);
    const stakeBaseUnits = toBaseUnits(params.amount);
    const userTokenAccount = await getOrCreateAssociatedTokenAccount(
      solanaConnection,
      payer,
      mint,
      owner,
    );
    const circleWallet = params.circleId
      ? await this.requireCircleWallet(params.circleId)
      : null;
    const vaultTokenAccount = circleWallet
      ? await getOrCreateAssociatedTokenAccount(
          solanaConnection,
          payer,
          mint,
          parseSolanaPublicKey(circleWallet.public_key),
        )
      : await getOrCreateAssociatedTokenAccount(
          solanaConnection,
          payer,
          mint,
          payer.publicKey,
        );

    if (userTokenAccount.amount < stakeBaseUnits) {
      throw conflict("Insufficient SPL demo token balance", {
        walletAddress: params.walletAddress,
        available: fromBaseUnits(userTokenAccount.amount),
        required: params.amount,
      });
    }

    await transfer(
      solanaConnection,
      payer,
      userTokenAccount.address,
      vaultTokenAccount.address,
      creator,
      stakeBaseUnits,
    );

    const escrow = await createDemoEscrow({
      commitmentId: params.commitmentId,
      circleId: params.circleId,
      walletAddress: params.walletAddress,
      amount: params.amount,
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
      mode: env.ESCROW_MODE,
    });

    const updatedUserAccount = await getAccount(solanaConnection, userTokenAccount.address);
    await upsertDemoBalance({
      walletAddress: params.walletAddress,
      amount: fromBaseUnits(updatedUserAccount.amount),
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });

    return toEscrowStatus(escrow);
  }

  private async releaseSplTokenStake(escrow: DemoEscrowRecord): Promise<void> {
    const payer = getServerKeypair();
    const mint = getMintPublicKey();
    const owner = parseSolanaPublicKey(escrow.wallet_address);
    const circleWallet = escrow.circle_id
      ? await this.requireCircleWallet(escrow.circle_id)
      : null;
    const userTokenAccount = await getOrCreateAssociatedTokenAccount(
      solanaConnection,
      payer,
      mint,
      owner,
    );
    const vaultOwner = circleWallet
      ? parseSolanaPublicKey(circleWallet.public_key)
      : payer.publicKey;
    const vaultAuthority = circleWallet
      ? keypairFromEncryptedPrivateKey(circleWallet.encrypted_private_key)
      : payer;
    const vaultTokenAccount = await getAssociatedTokenAddress(mint, vaultOwner);

    await transfer(
      solanaConnection,
      payer,
      vaultTokenAccount,
      userTokenAccount.address,
      vaultAuthority,
      toBaseUnits(Number(escrow.amount)),
    );

    const updatedUserAccount = await getAccount(solanaConnection, userTokenAccount.address);
    await upsertDemoBalance({
      walletAddress: escrow.wallet_address,
      amount: fromBaseUnits(updatedUserAccount.amount),
      tokenSymbol: env.TOKEN_SYMBOL,
      tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
      environment: env.SOLANA_ENVIRONMENT,
    });
  }

  private async requireCircleWallet(circleId: string): Promise<CircleWalletRecord> {
    const circleWallet = await findCircleWalletByCircleId(circleId);

    if (!circleWallet) {
      throw notFound("Circle wallet not found", { circleId });
    }

    return circleWallet;
  }
}

export const chainService = new DemoChainService();
