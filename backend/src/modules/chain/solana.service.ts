import { Connection, PublicKey } from "@solana/web3.js";

import { env } from "../../lib/env.js";
import { invalidPublicKey } from "../../lib/errors.js";

export const solanaConnection = new Connection(env.SOLANA_RPC_URL, "confirmed");

export const assertDevnet = async () => {
  if (env.SOLANA_ENVIRONMENT !== "devnet" ||
      await solanaConnection.getGenesisHash() !== "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG") {
    throw new Error("Expected Solana devnet");
  }
};

export const parseSolanaPublicKey = (publicKey: string): PublicKey => {
  try {
    return new PublicKey(publicKey);
  } catch {
    throw invalidPublicKey(publicKey);
  }
};

export const checkSolanaRpcHealth = async (): Promise<boolean> => {
  try {
    await solanaConnection.getLatestBlockhash("confirmed");
    return true;
  } catch {
    return false;
  }
};
