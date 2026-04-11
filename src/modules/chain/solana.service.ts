import { Connection, PublicKey } from "@solana/web3.js";

import { env } from "../../lib/env.js";
import { invalidPublicKey } from "../../lib/errors.js";

export const solanaConnection = new Connection(env.SOLANA_RPC_URL, "confirmed");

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
