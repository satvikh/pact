import { supabase } from "../../lib/supabase.js";

export type CircleWalletRecord = {
  circle_id: string;
  public_key: string;
  encrypted_private_key: string;
  vault_token_account: string | null;
  environment: string;
  created_at: string;
  updated_at: string;
};

const circleWalletColumns =
  "circle_id,public_key,encrypted_private_key,vault_token_account,environment,created_at,updated_at";

export const createCircleWalletRecord = async (input: {
  circleId: string;
  publicKey: string;
  encryptedPrivateKey: string;
  vaultTokenAccount?: string | null;
  environment: string;
}): Promise<CircleWalletRecord> => {
  const { data, error } = await supabase
    .from("circle_wallets")
    .insert({
      circle_id: input.circleId,
      public_key: input.publicKey,
      encrypted_private_key: input.encryptedPrivateKey,
      vault_token_account: input.vaultTokenAccount ?? null,
      environment: input.environment,
    })
    .select(circleWalletColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as CircleWalletRecord;
};

export const findCircleWalletByCircleId = async (
  circleId: string,
): Promise<CircleWalletRecord | null> => {
  const { data, error } = await supabase
    .from("circle_wallets")
    .select(circleWalletColumns)
    .eq("circle_id", circleId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as CircleWalletRecord | null;
};

export const updateCircleWalletVault = async (
  circleId: string,
  vaultTokenAccount: string,
): Promise<CircleWalletRecord> => {
  const { data, error } = await supabase
    .from("circle_wallets")
    .update({
      vault_token_account: vaultTokenAccount,
      updated_at: new Date().toISOString(),
    })
    .eq("circle_id", circleId)
    .select(circleWalletColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as CircleWalletRecord;
};
