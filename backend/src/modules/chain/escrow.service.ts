import { supabase } from "../../lib/supabase.js";

export type DemoEscrowRecord = {
  id: string;
  circle_id: string | null;
  commitment_id: string;
  wallet_address: string;
  amount: number | string;
  token_symbol: string;
  token_mint_address: string;
  environment: string;
  mode: string;
  status: "locked" | "released" | "forfeited";
  created_at: string;
  updated_at: string;
};

const escrowColumns =
  "id,circle_id,commitment_id,wallet_address,amount,token_symbol,token_mint_address,environment,mode,status,created_at,updated_at";

export const createDemoEscrow = async (input: {
  commitmentId: string;
  circleId?: string | null;
  walletAddress: string;
  amount: number;
  tokenSymbol: string;
  tokenMintAddress: string;
  environment: string;
  mode: string;
}): Promise<DemoEscrowRecord> => {
  const { data, error } = await supabase
    .from("demo_escrows")
    .insert({
      commitment_id: input.commitmentId,
      circle_id: input.circleId ?? null,
      wallet_address: input.walletAddress,
      amount: input.amount,
      token_symbol: input.tokenSymbol,
      token_mint_address: input.tokenMintAddress,
      environment: input.environment,
      mode: input.mode,
      status: "locked",
    })
    .select(escrowColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DemoEscrowRecord;
};

export const findDemoEscrowById = async (
  escrowId: string,
): Promise<DemoEscrowRecord | null> => {
  const { data, error } = await supabase
    .from("demo_escrows")
    .select(escrowColumns)
    .eq("id", escrowId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DemoEscrowRecord | null;
};

export const updateDemoEscrowStatus = async (
  escrowId: string,
  status: DemoEscrowRecord["status"],
): Promise<DemoEscrowRecord> => {
  const { data, error } = await supabase
    .from("demo_escrows")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", escrowId)
    .select(escrowColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DemoEscrowRecord;
};
