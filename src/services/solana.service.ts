import { chainService } from "../modules/chain/chain.service.js";
import { solanaConnection, parseSolanaPublicKey } from "../modules/chain/solana.service.js";
import type { WalletBalance } from "../types/wallet.js";

export const getWalletBalance = async (publicKey: string): Promise<WalletBalance> => {
  const walletPublicKey = parseSolanaPublicKey(publicKey);
  const balance = await chainService.getUserTokenBalance(walletPublicKey.toBase58());

  return {
    publicKey: walletPublicKey.toBase58(),
    demoTokenBalance: balance.amount,
    tokenSymbol: balance.tokenSymbol,
    tokenMintAddress: balance.tokenMintAddress,
    environment: balance.environment,
    escrowMode: balance.escrowMode,
  };
};

export { solanaConnection };
