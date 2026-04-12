import { z } from "zod";

export type UserDto = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
};

export type WalletDto = {
  publicKey: string;
  demoTokenBalance?: number;
  tokenSymbol?: string;
  tokenMintAddress?: string;
  environment?: string;
  escrowMode?: string;
};

export type DbUser = {
  id: string;
  auth0_sub: string | null;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
};

export type DbWallet = {
  id: string;
  user_id: string;
  public_key: string;
  encrypted_private_key: string;
  created_at: string;
};
