import { supabase } from "../../lib/supabase.js";
import type { CircleResolutionMode, DbCircle } from "./circles.types.js";

const circleColumns =
  "id,creator_user_id,title,description,stake_amount,deadline,status,resolution_mode,onchain_circle_address,onchain_vault_address,chain_sync_status,chain_sync_error,created_at,resolved_at";

type CreateCircleInput = {
  creatorUserId: string;
  title: string;
  description?: string | null;
  stakeAmount?: number;
  deadline?: string;
  resolutionMode?: CircleResolutionMode;
};

export const createCircle = async (input: CreateCircleInput): Promise<DbCircle> => {
  const { data, error } = await supabase
    .from("circles")
    .insert({
      creator_user_id: input.creatorUserId,
      title: input.title,
      description: input.description ?? null,
      stake_amount: input.stakeAmount ?? 1,
      deadline: input.deadline ?? new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(),
      status: "funding",
      resolution_mode: input.resolutionMode ?? "vote",
      onchain_circle_address: null,
      onchain_vault_address: null,
    })
    .select(circleColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbCircle;
};

export const deleteCircleById = async (circleId: string): Promise<void> => {
  const { error } = await supabase.from("circles").delete().eq("id", circleId);

  if (error) {
    throw error;
  }
};

export const updateCircleChainAddresses = async (
  circleId: string,
  input: {
    onchainCircleAddress: string;
    onchainVaultAddress: string;
    chainSyncStatus?: "pending" | "synced" | "failed";
    chainSyncError?: string | null;
  },
): Promise<DbCircle> => {
  const { data, error } = await supabase
    .from("circles")
    .update({
      onchain_circle_address: input.onchainCircleAddress,
      onchain_vault_address: input.onchainVaultAddress,
      chain_sync_status: input.chainSyncStatus ?? "synced",
      chain_sync_error: input.chainSyncError ?? null,
    })
    .eq("id", circleId)
    .select(circleColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbCircle;
};

export const updateCircleChainSyncStatus = async (
  circleId: string,
  input: {
    chainSyncStatus: "pending" | "synced" | "failed";
    chainSyncError?: string | null;
  },
): Promise<DbCircle> => {
  const { data, error } = await supabase
    .from("circles")
    .update({
      chain_sync_status: input.chainSyncStatus,
      chain_sync_error: input.chainSyncError ?? null,
    })
    .eq("id", circleId)
    .select(circleColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbCircle;
};

export const findCircleById = async (circleId: string): Promise<DbCircle | null> => {
  const { data, error } = await supabase
    .from("circles")
    .select(circleColumns)
    .eq("id", circleId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbCircle | null;
};

export const findCirclesByIds = async (circleIds: string[]): Promise<DbCircle[]> => {
  if (circleIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("circles")
    .select(circleColumns)
    .in("id", circleIds)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCircle[];
};
