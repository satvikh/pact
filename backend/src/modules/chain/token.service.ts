import { supabase } from "../../lib/supabase.js";

export type DemoBalanceRecord = {
  wallet_address: string;
  amount: number | string;
  token_symbol: string;
  token_mint_address: string;
  environment: string;
  updated_at: string;
};

export const findDemoBalance = async (
  walletAddress: string,
): Promise<DemoBalanceRecord | null> => {
  const { data, error } = await supabase
    .from("demo_wallet_balances")
    .select("wallet_address,amount,token_symbol,token_mint_address,environment,updated_at")
    .eq("wallet_address", walletAddress)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DemoBalanceRecord | null;
};

export const upsertDemoBalance = async (input: {
  walletAddress: string;
  amount: number;
  tokenSymbol: string;
  tokenMintAddress: string;
  environment: string;
}): Promise<DemoBalanceRecord> => {
  const { data, error } = await supabase
    .from("demo_wallet_balances")
    .upsert(
      {
        wallet_address: input.walletAddress,
        amount: input.amount,
        token_symbol: input.tokenSymbol,
        token_mint_address: input.tokenMintAddress,
        environment: input.environment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "wallet_address" },
    )
    .select("wallet_address,amount,token_symbol,token_mint_address,environment,updated_at")
    .single();

  if (error) {
    throw error;
  }

  return data as DemoBalanceRecord;
};
