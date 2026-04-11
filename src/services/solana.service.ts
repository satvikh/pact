import { Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";

import { env } from "../lib/env.js";
import { internal, invalidPublicKey } from "../lib/errors.js";
import type { WalletBalance } from "../types/wallet.js";

export const solanaConnection = new Connection(env.SOLANA_RPC_URL, "confirmed");

const parsePublicKey = (publicKey: string): PublicKey => {
  try {
    return new PublicKey(publicKey);
  } catch {
    throw invalidPublicKey(publicKey);
  }
};

export const getWalletBalance = async (publicKey: string): Promise<WalletBalance> => {
  const walletPublicKey = parsePublicKey(publicKey);

  try {
    const lamports = await solanaConnection.getBalance(walletPublicKey);

    return {
      publicKey: walletPublicKey.toBase58(),
      lamports,
      solBalance: lamports / LAMPORTS_PER_SOL,
    };
  } catch (error) {
    throw internal("Could not fetch Solana wallet balance", {
      publicKey: walletPublicKey.toBase58(),
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};
