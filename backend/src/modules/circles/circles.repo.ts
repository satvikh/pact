import { supabase } from "../../lib/supabase.js";
import type { CircleResolutionMode, DbCircle } from "./circles.types.js";

const circleColumns =
  "id,creator_user_id,title,description,stake_amount,deadline,status,resolution_mode,onchain_circle_address,onchain_vault_address,chain_sync_status,chain_sync_error,created_at,resolved_at";
const legacyCircleColumns =
  "id,creator_user_id,title,description,stake_amount,deadline,status,resolution_mode,onchain_circle_address,onchain_vault_address,created_at,resolved_at";
let chainSyncColumnsMissing = false;

const isMissingChainSyncColumn = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "42703" &&
  "message" in error &&
  typeof (error as { message?: unknown }).message === "string" &&
  ((error as { message: string }).message.includes("chain_sync_status") ||
    (error as { message: string }).message.includes("chain_sync_error"));

const normalizeCircle = (data: unknown): DbCircle => {
  const circle = data as Omit<DbCircle, "chain_sync_status" | "chain_sync_error"> & {
    chain_sync_status?: DbCircle["chain_sync_status"];
    chain_sync_error?: string | null;
  };

  return {
    ...circle,
    chain_sync_status:
      circle.chain_sync_status ??
      (circle.onchain_circle_address && circle.onchain_vault_address ? "synced" : "pending"),
    chain_sync_error: circle.chain_sync_error ?? null,
  };
};

const normalizeCircles = (data: unknown[] | null): DbCircle[] =>
  (data ?? []).map(normalizeCircle);

const selectedCircleColumns = () =>
  chainSyncColumnsMissing ? legacyCircleColumns : circleColumns;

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
    .select(selectedCircleColumns())
    .single();

  if (error) {
    if (!chainSyncColumnsMissing && isMissingChainSyncColumn(error)) {
      chainSyncColumnsMissing = true;
      return createCircle(input);
    }

    throw error;
  }

  return normalizeCircle(data);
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
  const patch = chainSyncColumnsMissing
    ? {
        onchain_circle_address: input.onchainCircleAddress,
        onchain_vault_address: input.onchainVaultAddress,
      }
    : {
        onchain_circle_address: input.onchainCircleAddress,
        onchain_vault_address: input.onchainVaultAddress,
        chain_sync_status: input.chainSyncStatus ?? "synced",
        chain_sync_error: input.chainSyncError ?? null,
      };

  const { data, error } = await supabase
    .from("circles")
    .update(patch)
    .eq("id", circleId)
    .select(selectedCircleColumns())
    .single();

  if (error) {
    if (!chainSyncColumnsMissing && isMissingChainSyncColumn(error)) {
      chainSyncColumnsMissing = true;
      return updateCircleChainAddresses(circleId, input);
    }

    throw error;
  }

  return normalizeCircle(data);
};

export const updateCircleChainSyncStatus = async (
  circleId: string,
  input: {
    chainSyncStatus: "pending" | "synced" | "failed";
    chainSyncError?: string | null;
  },
): Promise<DbCircle> => {
  if (chainSyncColumnsMissing) {
    const circle = await findCircleById(circleId);
    if (!circle) {
      throw new Error(`Circle not found after chain sync fallback: ${circleId}`);
    }
    return circle;
  }

  const { data, error } = await supabase
    .from("circles")
    .update({
      chain_sync_status: input.chainSyncStatus,
      chain_sync_error: input.chainSyncError ?? null,
    })
    .eq("id", circleId)
    .select(selectedCircleColumns())
    .single();

  if (error) {
    if (!chainSyncColumnsMissing && isMissingChainSyncColumn(error)) {
      chainSyncColumnsMissing = true;
      return updateCircleChainSyncStatus(circleId, input);
    }

    throw error;
  }

  return normalizeCircle(data);
};

export const findCircleById = async (circleId: string): Promise<DbCircle | null> => {
  const { data, error } = await supabase
    .from("circles")
    .select(selectedCircleColumns())
    .eq("id", circleId)
    .maybeSingle();

  if (error) {
    if (!chainSyncColumnsMissing && isMissingChainSyncColumn(error)) {
      chainSyncColumnsMissing = true;
      return findCircleById(circleId);
    }

    throw error;
  }

  return data ? normalizeCircle(data) : null;
};

export const findCirclesByIds = async (circleIds: string[]): Promise<DbCircle[]> => {
  if (circleIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("circles")
    .select(selectedCircleColumns())
    .in("id", circleIds)
    .order("created_at", { ascending: false });

  if (error) {
    if (!chainSyncColumnsMissing && isMissingChainSyncColumn(error)) {
      chainSyncColumnsMissing = true;
      return findCirclesByIds(circleIds);
    }

    throw error;
  }

  return normalizeCircles(data);
};
