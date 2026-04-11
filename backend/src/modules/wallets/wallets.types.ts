import { z } from "zod";

export const walletBalanceParamsSchema = z.object({
  publicKey: z.string().trim().min(1, "Public key is required"),
});

export type WalletBalanceParams = z.infer<typeof walletBalanceParamsSchema>;

export type WalletBalance = {
  publicKey: string;
  demoTokenBalance: number;
  tokenSymbol: string;
  tokenMintAddress: string;
  environment: string;
  escrowMode: string;
};

export type WalletBalanceResponse = {
  wallet: WalletBalance;
};

export type DbWallet = {
  id: string;
  user_id: string;
  public_key: string;
  encrypted_private_key: string;
  created_at: string;
};
