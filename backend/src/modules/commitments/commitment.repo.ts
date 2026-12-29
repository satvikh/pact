import { supabase } from "../../lib/supabase.js";
import type {
  CommitmentStatus,
  DbCommitment,
  DbCommitmentValidator,
  DbProofSubmission,
  DbVote,
} from "./commitment.types.js";

const commitmentColumns =
  "id,circle_id,creator_id,title,description,stake_amount,token_symbol,token_mint_address,environment,deadline,proof_type,status,pending,lock_signature,refund_signature,escrow_mode,escrow_reference,resolution_rule,created_at,updated_at";
const legacyCommitmentColumns =
  "id,creator_id,title,description,stake_amount,token_symbol,token_mint_address,environment,deadline,proof_type,status,pending,lock_signature,refund_signature,escrow_mode,escrow_reference,resolution_rule,created_at,updated_at";
let circleIdColumnMissing = false;

const isMissingCircleIdColumn = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "42703" &&
  "message" in error &&
  typeof (error as { message?: unknown }).message === "string" &&
  (error as { message: string }).message.includes("circle_id");

const selectedCommitmentColumns = () =>
  circleIdColumnMissing ? legacyCommitmentColumns : commitmentColumns;

const normalizeCommitment = (data: unknown): DbCommitment => {
  const commitment = data as Omit<DbCommitment, "circle_id"> & {
    circle_id?: string | null;
  };

  return {
    ...commitment,
    circle_id: commitment.circle_id ?? null,
  };
};

const normalizeCommitments = (data: unknown[] | null): DbCommitment[] =>
  (data ?? []).map(normalizeCommitment);

export const findCommitmentById = async (commitmentId: string): Promise<DbCommitment | null> => {
  const { data, error } = await (supabase as any)
    .from("commitments")
    .select(selectedCommitmentColumns())
    .eq("id", commitmentId)
    .maybeSingle();

  if (error) {
    if (!circleIdColumnMissing && isMissingCircleIdColumn(error)) {
      circleIdColumnMissing = true;
      return findCommitmentById(commitmentId);
    }

    throw error;
  }

  return data ? normalizeCommitment(data) : null;
};

export const listCommitmentRecords = async (filters: {
  creatorId?: string;
  status?: CommitmentStatus;
  circleId?: string;
}): Promise<DbCommitment[]> => {
  let query = (supabase as any)
    .from("commitments")
    .select(selectedCommitmentColumns())
    .order("created_at", { ascending: false });

  if (filters.creatorId) {
    query = query.eq("creator_id", filters.creatorId);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.circleId && !circleIdColumnMissing) {
    query = query.eq("circle_id", filters.circleId);
  }

  const { data, error } = await query;

  if (error) {
    if (!circleIdColumnMissing && isMissingCircleIdColumn(error)) {
      circleIdColumnMissing = true;
      return listCommitmentRecords(filters);
    }

    throw error;
  }

  return normalizeCommitments(data);
};

export const findCommitmentsByIds = async (
  commitmentIds: string[],
  status?: CommitmentStatus,
  circleId?: string,
): Promise<DbCommitment[]> => {
  if (commitmentIds.length === 0) {
    return [];
  }

  let query = (supabase as any)
    .from("commitments")
    .select(selectedCommitmentColumns())
    .in("id", commitmentIds)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  if (circleId && !circleIdColumnMissing) {
    query = query.eq("circle_id", circleId);
  }

  const { data, error } = await query;

  if (error) {
    if (!circleIdColumnMissing && isMissingCircleIdColumn(error)) {
      circleIdColumnMissing = true;
      return findCommitmentsByIds(commitmentIds, status, circleId);
    }

    throw error;
  }

  return normalizeCommitments(data);
};

export const findValidatorsByCommitmentIds = async (
  commitmentIds: string[],
): Promise<DbCommitmentValidator[]> => {
  if (commitmentIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("commitment_validators")
    .select("id,commitment_id,validator_id,created_at")
    .in("commitment_id", commitmentIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCommitmentValidator[];
};

export const findCommitmentIdsByValidatorId = async (validatorId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from("commitment_validators")
    .select("commitment_id")
    .eq("validator_id", validatorId);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => row.commitment_id as string);
};

export const findProofByCommitmentIds = async (
  commitmentIds: string[],
): Promise<DbProofSubmission[]> => {
  if (commitmentIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("proof_submissions")
    .select("id,commitment_id,image_url,note,submitted_at")
    .in("commitment_id", commitmentIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbProofSubmission[];
};

export const findVotesByCommitmentIds = async (commitmentIds: string[]): Promise<DbVote[]> => {
  if (commitmentIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("votes")
    .select("id,commitment_id,validator_id,decision,voted_at")
    .in("commitment_id", commitmentIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbVote[];
};
