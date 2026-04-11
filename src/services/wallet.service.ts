import { createWallet } from "../repositories/wallet.repo.js";
import { generateSolanaWallet } from "../modules/chain/wallet.service.js";
import type { DbWallet } from "../types/user.js";

export const createWalletForUser = async (userId: string): Promise<DbWallet> => {
  const wallet = generateSolanaWallet();

  return createWallet({
    userId,
    publicKey: wallet.publicKey,
    encryptedPrivateKey: wallet.encryptedPrivateKey,
  });
};
