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
  solBalance?: number | null;
  solUsdPrice?: number;
  solUsdValue?: number | null;
  environment?: string;
};

export type DbUser = {
  id: string;
  supabase_auth_user_id: string | null;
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
