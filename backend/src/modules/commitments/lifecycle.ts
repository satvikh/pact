import { badRequest, conflict, forbidden } from "../../lib/errors.js";
import type {
  CreateCommitmentInput,
  DbCommitment,
  DbCommitmentValidator,
  DbProofSubmission,
  DbVote,
} from "./commitment.types.js";

const resolvedStatuses = new Set(["won", "lost", "cancelled"]);

export const assertCanCreateCommitment = (input: CreateCommitmentInput): void => {
  if (new Date(input.deadline).getTime() <= Date.now()) {
    throw badRequest("Deadline must be in the future", { deadline: input.deadline });
  }

  const uniqueValidatorIds = new Set(input.validatorIds);
  if (uniqueValidatorIds.size !== input.validatorIds.length) {
    throw conflict("Validator IDs must be unique");
  }

  if (input.validatorIds.includes(input.creatorId)) {
    throw badRequest("Creator cannot be a validator for this MVP flow", {
      creatorId: input.creatorId,
    });
  }
};

export const canSubmitProof = (commitment: DbCommitment, proof: DbProofSubmission | null): boolean => {
  return (
    !commitment.pending &&
    Date.parse(commitment.deadline) > Date.now() &&
    commitment.status === "awaiting_proof" &&
    !proof
  );
};

export const assertCanSubmitProof = (
  commitment: DbCommitment,
  proof: DbProofSubmission | null,
): void => {
  if (proof) {
    throw conflict("Proof has already been submitted", {
      commitmentId: commitment.id,
    });
  }

  if (!canSubmitProof(commitment, proof)) {
    throw conflict("Proof cannot be submitted in the current commitment status", {
      status: commitment.status,
    });
  }
};

export const assertCanViewCommitment = (
  commitment: DbCommitment,
  validators: DbCommitmentValidator[],
  userId: string,
): void => {
  const isParticipant =
    commitment.creator_id === userId ||
    validators.some((validator) => validator.validator_id === userId);

  if (!isParticipant) {
    throw forbidden("Only commitment participants can view this commitment", {
      commitmentId: commitment.id,
      userId,
    });
  }
};

export const assertCommitmentCreator = (commitment: DbCommitment, userId: string): void => {
  if (commitment.creator_id !== userId) {
    throw forbidden("Only the commitment creator can perform this action", {
      commitmentId: commitment.id,
      userId,
    });
  }
};

export const canVote = (
  commitment: DbCommitment,
  validators: DbCommitmentValidator[],
  votes: DbVote[],
  validatorId: string,
): boolean => {
  const assigned = validators.some((validator) => validator.validator_id === validatorId);
  const hasVoted = votes.some((vote) => vote.validator_id === validatorId);

  return (
    !commitment.pending &&
    Date.parse(commitment.deadline) + 86400000 > Date.now() &&
    commitment.status === "awaiting_votes" &&
    assigned &&
    !hasVoted
  );
};

export const assertCanVote = (
  commitment: DbCommitment,
  validators: DbCommitmentValidator[],
  votes: DbVote[],
  validatorId: string,
): void => {
  if (resolvedStatuses.has(commitment.status)) {
    throw conflict("Resolved commitments cannot be voted on", {
      status: commitment.status,
    });
  }

  if (
    commitment.pending ||
    Date.parse(commitment.deadline) + 86400000 <= Date.now() ||
    commitment.status !== "awaiting_votes"
  ) {
    throw conflict("Votes cannot be cast before proof submission", {
      status: commitment.status,
    });
  }

  if (!validators.some((validator) => validator.validator_id === validatorId)) {
    throw forbidden("Only assigned validators can vote on this commitment", {
      validatorId,
    });
  }

  if (votes.some((vote) => vote.validator_id === validatorId)) {
    throw conflict("Validator has already voted on this commitment", {
      validatorId,
    });
  }
};
