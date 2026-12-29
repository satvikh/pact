export type WalletBalance = {
  publicKey: string;
  tokenBalance: number;
  solBalance: number | null;
  solUsdPrice: number;
  solUsdValue: number | null;
  environment: string;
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
