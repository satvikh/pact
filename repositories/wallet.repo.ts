import { supabase } from "../lib/supabase.js";
import type { DbWallet } from "../types/user.js";

type CreateWalletInput = {
  userId: string;
  publicKey: string;
  encryptedPrivateKey: string;
};

export const createWallet = async (input: CreateWalletInput): Promise<DbWallet> => {
  const { data, error } = await supabase
    .from("wallets")
    .insert({
      user_id: input.userId,
      public_key: input.publicKey,
      encrypted_private_key: input.encryptedPrivateKey,
    })
    .select("id,user_id,public_key,encrypted_private_key,created_at")
    .single();

  if (error) {
    throw error;
  }

  return data as DbWallet;
};
