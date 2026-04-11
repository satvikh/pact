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
