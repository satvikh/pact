import { chainService } from "../chain/chain.service.js";
import { parseSolanaPublicKey } from "../chain/solana.service.js";
import { generateSolanaWallet } from "../chain/wallet.service.js";
import { createWallet } from "./wallets.repo.js";
import type { DbWallet, WalletBalance } from "./wallets.types.js";

export const createWalletForUser = async (userId: string): Promise<DbWallet> => {
  const wallet = generateSolanaWallet();

  return createWallet({
    userId,
    publicKey: wallet.publicKey,
    encryptedPrivateKey: wallet.encryptedPrivateKey,
  });
};

export const getWalletBalance = async (publicKey: string): Promise<WalletBalance> => {
  const walletPublicKey = parseSolanaPublicKey(publicKey);
  const walletAddress = walletPublicKey.toBase58();
  const solBalance = await chainService.getUserSolBalance(walletAddress);

  return {
    publicKey: walletAddress,
    tokenBalance: (await chainService.getUserTokenBalance(walletAddress)).amount,
    solBalance: solBalance.amount,
    solUsdPrice: solBalance.usdPrice,
    solUsdValue: solBalance.usdValue,
    environment: solBalance.environment,
  };
};
