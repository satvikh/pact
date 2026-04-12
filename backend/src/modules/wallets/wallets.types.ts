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
