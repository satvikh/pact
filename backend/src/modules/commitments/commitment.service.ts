import { chainService } from "../chain/chain.service.js";
import { AppError, badRequest, conflict, forbidden, internal, notFound } from "../../lib/errors.js";
import { findUsersByIds } from "../users/users.repo.js";
import type { DbUser } from "../users/users.types.js";
import { findWalletByUserId, findWalletsByUserIds } from "../wallets/wallets.repo.js";
import type { DbWallet } from "../wallets/wallets.types.js";
import { computeResolution, buildCommitmentTimeline } from "./resolution.service.js";
import {
  createCommitmentRecord,
  createCommitmentValidators,
  deleteCommitmentById,
  findCommitmentsByIds,
  findCommitmentById,
  findCommitmentIdsByValidatorId,
  findProofByCommitmentIds,
  findValidatorsByCommitmentIds,
  findVotesByCommitmentIds,
  insertProofSubmission,
  listCommitmentRecords,
  updateCommitmentRecord,
  upsertVote,
} from "./commitment.repo.js";
import {
  assertCanCreateCommitment,
  assertCommitmentCreator,
  assertCanSubmitProof,
  assertCanViewCommitment,
  assertCanVote,
} from "./lifecycle.js";
import type {
  CastVoteBody,
  CommitmentDto,
  CommitmentValidatorDto,
  CreateCommitmentBody,
  CreateCommitmentInput,
  DbCommitment,
  DbCommitmentValidator,
  DbProofSubmission,
  DbVote,
  GetCommitmentResponse,
  ListCommitmentsQuery,
  ListCommitmentsResponse,
  ProofSubmissionDto,
  SubmitProofBody,
  UserSummaryDto,
  VoteDto,
} from "./commitment.types.js";

const toUserSummary = (
  user: DbUser,
  walletsByUserId: Map<string, DbWallet>,
): UserSummaryDto => ({
  id: user.id,
  name: user.name,
  avatarUrl: user.avatar_url,
  walletAddress: walletsByUserId.get(user.id)?.public_key ?? null,
  createdAt: user.created_at,
});

const toValidatorDto = (
  validator: DbCommitmentValidator,
  usersById: Map<string, UserSummaryDto>,
): CommitmentValidatorDto => ({
  id: validator.id,
  validatorId: validator.validator_id,
  createdAt: validator.created_at,
  user: usersById.get(validator.validator_id),
});

const toProofDto = (proof: DbProofSubmission | null): ProofSubmissionDto | null =>
  proof
    ? {
        id: proof.id,
        commitmentId: proof.commitment_id,
        imageUrl: proof.image_url,
        note: proof.note,
        submittedAt: proof.submitted_at,
      }
    : null;

const toVoteDto = (vote: DbVote): VoteDto => ({
  id: vote.id,
  commitmentId: vote.commitment_id,
  validatorId: vote.validator_id,
  decision: vote.decision,
  votedAt: vote.voted_at,
});

const buildCommitmentDto = (
  commitment: DbCommitment,
  validators: DbCommitmentValidator[],
  proof: DbProofSubmission | null,
  votes: DbVote[],
  usersById: Map<string, UserSummaryDto>,
): CommitmentDto => ({
  id: commitment.id,
  creatorId: commitment.creator_id,
  creator: usersById.get(commitment.creator_id),
  title: commitment.title,
  description: commitment.description,
  stakeAmount: Number(commitment.stake_amount),
  tokenSymbol: commitment.token_symbol,
  tokenMintAddress: commitment.token_mint_address,
  environment: commitment.environment,
  deadline: commitment.deadline,
  proofType: commitment.proof_type,
  status: commitment.status,
  escrowMode: commitment.escrow_mode,
  escrowReference: commitment.escrow_reference,
  resolutionRule: commitment.resolution_rule,
  createdAt: commitment.created_at,
  updatedAt: commitment.updated_at,
  validators: validators.map((validator) => toValidatorDto(validator, usersById)),
  proof: toProofDto(proof),
  votes: votes.map(toVoteDto),
  timeline: buildCommitmentTimeline(commitment, proof, votes),
  escrow: {
    mode: commitment.escrow_mode,
    reference: commitment.escrow_reference,
    status:
      commitment.status === "won"
        ? "released"
        : commitment.status === "lost"
          ? "forfeited"
          : commitment.escrow_reference
            ? "locked"
            : "not_locked",
  },
});

const hydrateCommitments = async (
  commitments: DbCommitment[],
): Promise<CommitmentDto[]> => {
  const commitmentIds = commitments.map((commitment) => commitment.id);
  const validators = await findValidatorsByCommitmentIds(commitmentIds);
  const proofs = await findProofByCommitmentIds(commitmentIds);
  const votes = await findVotesByCommitmentIds(commitmentIds);
  const userIds = [
    ...new Set([
      ...commitments.map((commitment) => commitment.creator_id),
      ...validators.map((validator) => validator.validator_id),
    ]),
  ];
  const users = await findUsersByIds(userIds);
  const wallets = await findWalletsByUserIds(userIds);
  const walletsByUserId = new Map(wallets.map((wallet) => [wallet.user_id, wallet]));
  const usersById = new Map(
    users.map((user) => [user.id, toUserSummary(user, walletsByUserId)]),
  );

  return commitments.map((commitment) =>
    buildCommitmentDto(
      commitment,
      validators.filter((validator) => validator.commitment_id === commitment.id),
      proofs.find((proof) => proof.commitment_id === commitment.id) ?? null,
      votes.filter((vote) => vote.commitment_id === commitment.id),
      usersById,
    ),
  );
};

const assertUsersExist = async (userIds: string[]): Promise<void> => {
  const uniqueUserIds = [...new Set(userIds)];
  const users = await findUsersByIds(uniqueUserIds);
  const found = new Set(users.map((user) => user.id));
  const missingUserIds = uniqueUserIds.filter((userId) => !found.has(userId));

  if (missingUserIds.length > 0) {
    throw notFound("One or more users do not exist", { missingUserIds });
  }
};

export const createCommitment = async (
  input: CreateCommitmentBody,
  creatorId: string,
): Promise<GetCommitmentResponse> => {
  const payload: CreateCommitmentInput = {
    ...input,
    creatorId,
  };

  assertCanCreateCommitment(payload);

  const chainConfig = chainService.getConfig();
  if (payload.environment !== chainConfig.environment) {
    throw badRequest("Commitment environment must match configured demo environment", {
      configured: chainConfig.environment,
    });
  }

  await assertUsersExist([payload.creatorId, ...payload.validatorIds]);
  const creatorWallet = await findWalletByUserId(payload.creatorId);
  if (!creatorWallet) {
    throw notFound("Creator wallet not found", { creatorId: payload.creatorId });
  }

  let commitment: DbCommitment | null = null;

  try {
    commitment = await createCommitmentRecord(payload);
    await createCommitmentValidators(commitment.id, payload.validatorIds);

    if (payload.lockStake) {
      const escrow = await chainService.lockStake({
        commitmentId: commitment.id,
        walletAddress: creatorWallet.public_key,
        amount: payload.stakeAmount,
      });
      commitment = await updateCommitmentRecord(commitment.id, {
        escrow_reference: escrow.reference,
      });
    }

    const [dto] = await hydrateCommitments([commitment]);
    return { commitment: dto };
  } catch (error) {
    if (commitment) {
      await deleteCommitmentById(commitment.id);
    }

    if (error instanceof AppError) {
      throw error;
    }

    throw internal("Could not create commitment", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};

export const listCommitments = async (
  filters: ListCommitmentsQuery,
  currentUserId: string,
): Promise<ListCommitmentsResponse> => {
  const commitmentsById = new Map<string, DbCommitment>();

  if (filters.scope === "creator" || filters.scope === "all") {
    const created = await listCommitmentRecords({
      creatorId: currentUserId,
      status: filters.status,
    });
    for (const commitment of created) {
      commitmentsById.set(commitment.id, commitment);
    }
  }

  if (filters.scope === "validator" || filters.scope === "all") {
    const validatorCommitmentIds = await findCommitmentIdsByValidatorId(currentUserId);
    const validated = await findCommitmentsByIds(validatorCommitmentIds, filters.status);
    for (const commitment of validated) {
      commitmentsById.set(commitment.id, commitment);
    }
  }

  return { commitments: await hydrateCommitments([...commitmentsById.values()]) };
};

export const getCommitment = async (
  commitmentId: string,
  currentUserId: string,
): Promise<GetCommitmentResponse> => {
  const commitment = await findCommitmentById(commitmentId);
  if (!commitment) {
    throw notFound("Commitment not found", { commitmentId });
  }

  const validators = await findValidatorsByCommitmentIds([commitmentId]);
  assertCanViewCommitment(commitment, validators, currentUserId);

  const [dto] = await hydrateCommitments([commitment]);
  return { commitment: dto };
};

export const submitProof = async (
  commitmentId: string,
  input: SubmitProofBody,
  currentUserId: string,
): Promise<GetCommitmentResponse> => {
  const commitment = await findCommitmentById(commitmentId);
  if (!commitment) {
    throw notFound("Commitment not found", { commitmentId });
  }

  assertCommitmentCreator(commitment, currentUserId);
  const [existingProof] = await findProofByCommitmentIds([commitmentId]);
  assertCanSubmitProof(commitment, existingProof ?? null);

  await insertProofSubmission({
    commitmentId,
    imageUrl: input.imageUrl,
    note: input.note,
  });
  const updated = await updateCommitmentRecord(commitmentId, { status: "awaiting_votes" });

  return getCommitment(updated.id, currentUserId);
};

const applyResolution = async (
  commitment: DbCommitment,
  votes: DbVote[],
  validatorCount: number,
): Promise<DbCommitment> => {
  if (commitment.status === "won" || commitment.status === "lost") {
    return commitment;
  }

  const result = computeResolution(votes, validatorCount);
  if (!result.resolved || !result.status) {
    return commitment;
  }

  if (commitment.escrow_reference) {
    if (result.status === "won") {
      await chainService.releaseStake({
        commitmentId: commitment.id,
        escrowReference: commitment.escrow_reference,
      });
    } else {
      await chainService.forfeitStake({
        commitmentId: commitment.id,
        escrowReference: commitment.escrow_reference,
      });
    }
  }

  return updateCommitmentRecord(commitment.id, { status: result.status });
};

export const castVote = async (
  commitmentId: string,
  input: CastVoteBody,
  currentUserId: string,
): Promise<GetCommitmentResponse> => {
  const commitment = await findCommitmentById(commitmentId);
  if (!commitment) {
    throw notFound("Commitment not found", { commitmentId });
  }

  const validators = await findValidatorsByCommitmentIds([commitmentId]);
  const votes = await findVotesByCommitmentIds([commitmentId]);
  assertCanVote(commitment, validators, votes, currentUserId);

  await upsertVote({
    commitmentId,
    validatorId: currentUserId,
    decision: input.decision,
  });

  const refreshedVotes = await findVotesByCommitmentIds([commitmentId]);
  await applyResolution(commitment, refreshedVotes, validators.length);

  return getCommitment(commitmentId, currentUserId);
};

export const resolveCommitment = async (
  commitmentId: string,
  currentUserId: string,
): Promise<GetCommitmentResponse> => {
  const commitment = await findCommitmentById(commitmentId);
  if (!commitment) {
    throw notFound("Commitment not found", { commitmentId });
  }

  if (commitment.status === "awaiting_proof") {
    throw conflict("Cannot resolve before proof is submitted", {
      status: commitment.status,
    });
  }

  const validators = await findValidatorsByCommitmentIds([commitmentId]);
  assertCanViewCommitment(commitment, validators, currentUserId);
  const votes = await findVotesByCommitmentIds([commitmentId]);
  await applyResolution(commitment, votes, validators.length);

  return getCommitment(commitmentId, currentUserId);
};
