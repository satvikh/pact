import { chainService } from "../chain/chain.service.js";
import { AppError, badRequest, conflict, forbidden, internal, notFound } from "../../lib/errors.js";
import { findUsersByIds } from "../users/users.repo.js";
import { findCircleMembersByCircleId } from "../circles/circle-members.repo.js";
import { findCircleById, updateCircleChainAddresses } from "../circles/circles.repo.js";
import type { DbUser } from "../users/users.types.js";
import { findWalletByUserId, findWalletsByUserIds } from "../wallets/wallets.repo.js";
import type { DbWallet } from "../wallets/wallets.types.js";
import { computeResolution, buildCommitmentTimeline } from "./resolution.service.js";
import { uploadProofDataImage } from "./proof-storage.service.js";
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
  UploadProofImageBody,
  UploadProofImageResponse,
  UserSummaryDto,
  VoteDto,
} from "./commitment.types.js";

const mockedCircleAddress = (circleId: string): string => `mock-circle-${circleId}`;
const mockedCircleVaultAddress = (circleId: string): string => `mock-vault-${circleId}`;

const ensureCircleReadyForCommitments = async (
  circle: NonNullable<Awaited<ReturnType<typeof findCircleById>>>,
) => {
  const chainConfig = chainService.getConfig();
  const isReady =
    circle.chain_sync_status === "synced" &&
    Boolean(circle.onchain_circle_address) &&
    Boolean(circle.onchain_vault_address);

  if (isReady) {
    return circle;
  }

  if (chainConfig.escrowMode === "mocked") {
    return updateCircleChainAddresses(circle.id, {
      onchainCircleAddress: circle.onchain_circle_address ?? mockedCircleAddress(circle.id),
      onchainVaultAddress: circle.onchain_vault_address ?? mockedCircleVaultAddress(circle.id),
      chainSyncStatus: "synced",
      chainSyncError: null,
    });
  }

  throw conflict("Circle wallet is not ready for pacts yet", {
    circleId: circle.id,
    chainSyncStatus: circle.chain_sync_status,
    chainSyncError: circle.chain_sync_error,
  });
};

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
  circleId: commitment.circle_id,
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
  const chainConfig = chainService.getConfig();
  const circle = await findCircleById(input.circleId);
  if (!circle) {
    throw notFound("Circle not found", { circleId: input.circleId });
  }

  if (
    chainConfig.escrowMode === "spl_token" &&
    circle.chain_sync_status !== "synced" ||
    (chainConfig.escrowMode === "spl_token" &&
      (!circle.onchain_circle_address || !circle.onchain_vault_address))
  ) {
    throw conflict("Circle wallet is not ready for pacts yet", {
      circleId: input.circleId,
      chainSyncStatus: circle.chain_sync_status,
      chainSyncError: circle.chain_sync_error,
    });
  }

  const circleMembers = await findCircleMembersByCircleId(input.circleId);
  if (!circleMembers.some((member) => member.user_id === creatorId)) {
    throw forbidden("Only circle members can create pacts in this circle", {
      circleId: input.circleId,
      creatorId,
    });
  }

  const circleMemberIds = new Set(circleMembers.map((member) => member.user_id));
  const validatorIds =
    input.validatorIds ??
    circleMembers
      .filter((member) => member.user_id !== creatorId)
      .map((member) => member.user_id);

  const outsideCircleValidatorIds = validatorIds.filter(
    (validatorId) => !circleMemberIds.has(validatorId),
  );
  if (outsideCircleValidatorIds.length > 0) {
    throw forbidden("Pact validators must belong to the circle", {
      circleId: input.circleId,
      outsideCircleValidatorIds,
    });
  }

  if (validatorIds.length === 0) {
    throw conflict("Invite at least one other person before creating a pact in this circle", {
      circleId: input.circleId,
    });
  }

  const payload: CreateCommitmentInput = {
    ...input,
    validatorIds,
    creatorId,
  };

  assertCanCreateCommitment(payload);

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
        circleId: payload.circleId,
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
      circleId: filters.circleId,
    });
    for (const commitment of created) {
      commitmentsById.set(commitment.id, commitment);
    }
  }

  if (filters.scope === "validator" || filters.scope === "all") {
    const validatorCommitmentIds = await findCommitmentIdsByValidatorId(currentUserId);
    const validated = await findCommitmentsByIds(
      validatorCommitmentIds,
      filters.status,
      filters.circleId,
    );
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

export const uploadProofImage = async (
  commitmentId: string,
  input: UploadProofImageBody,
  currentUserId: string,
): Promise<UploadProofImageResponse> => {
  const commitment = await findCommitmentById(commitmentId);
  if (!commitment) {
    throw notFound("Commitment not found", { commitmentId });
  }

  assertCommitmentCreator(commitment, currentUserId);
  const [existingProof] = await findProofByCommitmentIds([commitmentId]);
  assertCanSubmitProof(commitment, existingProof ?? null);

  return uploadProofDataImage({
    commitmentId,
    dataUrl: input.dataUrl,
  });
};

/** Best-effort on-chain / demo escrow; must not block lifecycle status updates. */
const settleEscrowForOutcome = async (
  commitment: DbCommitment,
  outcome: "won" | "lost",
): Promise<void> => {
  if (!commitment.escrow_reference) {
    return;
  }

  try {
    if (outcome === "won") {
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
  } catch (error) {
    console.error("[commitments] escrow settlement failed", {
      commitmentId: commitment.id,
      outcome,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};

const applyResolution = async (
  commitment: DbCommitment,
  votes: DbVote[],
  validatorCount: number,
): Promise<DbCommitment> => {
  if (commitment.status === "won" || commitment.status === "lost") {
    await settleEscrowForOutcome(commitment, commitment.status);
    return commitment;
  }

  const result = computeResolution(votes, validatorCount);
  if (!result.resolved || !result.status) {
    return commitment;
  }

  const updated = await updateCommitmentRecord(commitment.id, { status: result.status });
  await settleEscrowForOutcome(updated, result.status);
  return updated;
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
