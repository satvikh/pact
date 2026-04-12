import { supabase } from "../../lib/supabase.js";
import { env } from "../../lib/env.js";
import type {
  CommitmentStatus,
  CreateCommitmentInput,
  DbCommitment,
  DbCommitmentValidator,
  DbProofSubmission,
  DbVote,
  VoteDecision,
} from "./commitment.types.js";

const commitmentColumns =
  "id,circle_id,creator_id,title,description,stake_amount,token_symbol,token_mint_address,environment,deadline,proof_type,status,escrow_mode,escrow_reference,resolution_rule,created_at,updated_at";
const legacyCommitmentColumns =
  "id,creator_id,title,description,stake_amount,token_symbol,token_mint_address,environment,deadline,proof_type,status,escrow_mode,escrow_reference,resolution_rule,created_at,updated_at";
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

export const createCommitmentRecord = async (
  input: CreateCommitmentInput,
): Promise<DbCommitment> => {
  const insertPayload: Record<string, unknown> = circleIdColumnMissing
    ? {
        creator_id: input.creatorId,
        title: input.title,
        description: input.description ?? null,
        stake_amount: input.stakeAmount,
        token_symbol: input.tokenSymbol,
        token_mint_address: input.tokenMintAddress,
        environment: input.environment,
        deadline: input.deadline,
        proof_type: input.proofType,
        status: "awaiting_proof",
        escrow_mode: env.ESCROW_MODE,
        escrow_reference: null,
        resolution_rule: "majority_approval",
      }
    : {
        creator_id: input.creatorId,
        circle_id: input.circleId,
        title: input.title,
        description: input.description ?? null,
        stake_amount: input.stakeAmount,
        token_symbol: input.tokenSymbol,
        token_mint_address: input.tokenMintAddress,
        environment: input.environment,
        deadline: input.deadline,
        proof_type: input.proofType,
        status: "awaiting_proof",
        escrow_mode: env.ESCROW_MODE,
        escrow_reference: null,
        resolution_rule: "majority_approval",
      };

  const { data, error } = await (supabase as any)
    .from("commitments")
    .insert(insertPayload)
    .select(selectedCommitmentColumns())
    .single();

  if (error) {
    if (!circleIdColumnMissing && isMissingCircleIdColumn(error)) {
      circleIdColumnMissing = true;
      return createCommitmentRecord(input);
    }

    throw error;
  }

  return normalizeCommitment(data);
};

export const updateCommitmentRecord = async (
  commitmentId: string,
  patch: Partial<{
    status: CommitmentStatus;
    escrow_reference: string | null;
  }>,
): Promise<DbCommitment> => {
  const { data, error } = await (supabase as any)
    .from("commitments")
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq("id", commitmentId)
    .select(selectedCommitmentColumns())
    .single();

  if (error) {
    if (!circleIdColumnMissing && isMissingCircleIdColumn(error)) {
      circleIdColumnMissing = true;
      return updateCommitmentRecord(commitmentId, patch);
    }

    throw error;
  }

  return normalizeCommitment(data);
};

export const findCommitmentById = async (
  commitmentId: string,
): Promise<DbCommitment | null> => {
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

export const deleteCommitmentById = async (commitmentId: string): Promise<void> => {
  const { error } = await supabase.from("commitments").delete().eq("id", commitmentId);

  if (error) {
    throw error;
  }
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

export const createCommitmentValidators = async (
  commitmentId: string,
  validatorIds: string[],
): Promise<DbCommitmentValidator[]> => {
  const { data, error } = await supabase
    .from("commitment_validators")
    .insert(
      validatorIds.map((validatorId) => ({
        commitment_id: commitmentId,
        validator_id: validatorId,
      })),
    )
    .select("id,commitment_id,validator_id,created_at");

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCommitmentValidator[];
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

export const findCommitmentIdsByValidatorId = async (
  validatorId: string,
): Promise<string[]> => {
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

export const insertProofSubmission = async (input: {
  commitmentId: string;
  imageUrl: string;
  note?: string | null;
}): Promise<DbProofSubmission> => {
  const { data, error } = await supabase
    .from("proof_submissions")
    .insert({
      commitment_id: input.commitmentId,
      image_url: input.imageUrl,
      note: input.note ?? null,
    })
    .select("id,commitment_id,image_url,note,submitted_at")
    .single();

  if (error) {
    throw error;
  }

  return data as DbProofSubmission;
};

export const findVotesByCommitmentIds = async (
  commitmentIds: string[],
): Promise<DbVote[]> => {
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

export const upsertVote = async (input: {
  commitmentId: string;
  validatorId: string;
  decision: VoteDecision;
}): Promise<DbVote> => {
  const { data, error } = await supabase
    .from("votes")
    .insert({
      commitment_id: input.commitmentId,
      validator_id: input.validatorId,
      decision: input.decision,
    })
    .select("id,commitment_id,validator_id,decision,voted_at")
    .single();

  if (error) {
    throw error;
  }

  return data as DbVote;
};
