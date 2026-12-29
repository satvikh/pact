import { supabase } from "../../lib/supabase.js";
import type { DbWallet } from "./wallets.types.js";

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

  if (error?.code==="23505") {
    const existing = await findWalletByUserId(input.userId);
    if(existing) return existing;
  }
  if (error) {
    throw error;
  }

  return data as DbWallet;
};

export const findWalletByUserId = async (userId: string): Promise<DbWallet | null> => {
  const { data, error } = await supabase
    .from("wallets")
    .select("id,user_id,public_key,encrypted_private_key,created_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbWallet | null;
};

export const findWalletByPublicKey = async (
  publicKey: string,
): Promise<DbWallet | null> => {
  const { data, error } = await supabase
    .from("wallets")
    .select("id,user_id,public_key,encrypted_private_key,created_at")
    .eq("public_key", publicKey)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbWallet | null;
};

export const findWalletsByUserIds = async (userIds: string[]): Promise<DbWallet[]> => {
  if (userIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("wallets")
    .select("id,user_id,public_key,encrypted_private_key,created_at")
    .in("user_id", userIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbWallet[];
};

export const listWallets = async (): Promise<DbWallet[]> => {
  const { data, error } = await supabase
    .from("wallets")
    .select("id,user_id,public_key,encrypted_private_key,created_at")
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DbWallet[];
};
