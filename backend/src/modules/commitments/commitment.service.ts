import { createHash } from "node:crypto";
import { supabase } from "../../lib/supabase.js";
import { advance, reconcile, checkRpc } from "./settlement.js";
import { chainService } from "../chain/chain.service.js";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { findUsersByIds } from "../users/users.repo.js";
import { findCircleMembersByCircleId } from "../circles/circle-members.repo.js";
import { findCircleById } from "../circles/circles.repo.js";
import type { DbUser } from "../users/users.types.js";
import { findWalletByUserId, findWalletsByUserIds } from "../wallets/wallets.repo.js";
import type { DbWallet } from "../wallets/wallets.types.js";
import { buildCommitmentTimeline } from "./resolution.service.js";
import { signProof, uploadProofDataImage } from "./proof-storage.service.js";
import {
  findCommitmentsByIds,
  findCommitmentById,
  findCommitmentIdsByValidatorId,
  findProofByCommitmentIds,
  findValidatorsByCommitmentIds,
  findVotesByCommitmentIds,
  listCommitmentRecords,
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

const toUserSummary = (user: DbUser, walletsByUserId: Map<string, DbWallet>): UserSummaryDto => ({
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
    status: commitment.pending ? "pending" : (commitment.escrowStatus ?? "not_locked"),
    lockSignature: commitment.lock_signature,
    refundSignature: commitment.refund_signature,
  },
});

const hydrateCommitments = async (commitments: DbCommitment[]): Promise<CommitmentDto[]> => {
  const commitmentIds = commitments.map((commitment) => commitment.id);
  const validators = await findValidatorsByCommitmentIds(commitmentIds);
  const proofs = await findProofByCommitmentIds(commitmentIds);
  if (!commitmentIds.length) return [];
  const { data, error } = await supabase
    .from("demo_escrows")
    .select("id,status")
    .in("commitment_id", commitmentIds);
  if (error) throw error;
  for (const c of commitments) c.escrowStatus = data.find((e) => e.id === c.escrow_reference)?.status;
  await Promise.all(
    proofs.map(async (proof) => {
      proof.image_url = await signProof(proof.commitment_id, proof.image_url);
    }),
  );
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
  const usersById = new Map(users.map((user) => [user.id, toUserSummary(user, walletsByUserId)]));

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

  const circleMembers = await findCircleMembersByCircleId(input.circleId);
  if (!circleMembers.some((member) => member.user_id === creatorId)) {
    throw forbidden("Only circle members can create pacts in this circle", {
      circleId: input.circleId,
      creatorId,
    });
  }

  if (
    chainConfig.escrowMode === "spl_token" &&
    (circle.chain_sync_status !== "synced" ||
      !circle.onchain_circle_address ||
      !circle.onchain_vault_address ||
      circle.onchain_vault_address.startsWith("mock-"))
  ) {
    throw conflict("Create a new circle with a ready devnet vault");
  }
  const circleMemberIds = new Set(circleMembers.map((member) => member.user_id));
  const validatorIds =
    input.validatorIds ??
    circleMembers.filter((member) => member.user_id !== creatorId).map((member) => member.user_id);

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

  const balance = await chainService.getUserTokenBalance(creatorWallet.public_key);
  const dedupe = createHash("sha256")
    .update(JSON.stringify({ ...payload, validatorIds: [...validatorIds].sort() }))
    .digest("hex");
  if (balance.amount < payload.stakeAmount) {
    const existing = await supabase
      .from("commitments")
      .select("id")
      .eq("creator_id", creatorId)
      .eq("request_key", dedupe)
      .maybeSingle();
    if (existing.data) return getCommitment(existing.data.id, creatorId);
    throw conflict("Insufficient demo token balance");
  }
  const { data, error } = await supabase.rpc("start_pact", {
    payload,
    mode: chainConfig.escrowMode,
    dedupe,
  });
  checkRpc(error);
  if (chainConfig.escrowMode === "spl_token") await reconcile(data);
  return getCommitment(data, creatorId);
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

  await signProof(commitmentId, input.imageUrl);
  await advance(commitmentId, "proof", currentUserId, input);
  return getCommitment(commitmentId, currentUserId);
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

  await advance(commitmentId, "vote", currentUserId, input);
  return getCommitment(commitmentId, currentUserId);
};

export const resolveCommitment = async (id: string, user: string) => {
  await getCommitment(id, user);
  await advance(id, "tick", user);
  return getCommitment(id, user);
};

export const changeCommitment = async (
  id: string,
  user: string,
  action: "cancel" | "edit",
  args?: object,
) => {
  const c = await findCommitmentById(id);
  if (!c) throw notFound("Commitment not found");
  assertCommitmentCreator(c, user);
  await advance(id, action, user, args);
  return getCommitment(id, user);
};
