import type {
  CommitmentStatus,
  DbCommitment,
  DbProofSubmission,
  DbVote,
  TimelineEventDto,
  VoteDecision,
} from "../commitments/commitment.types.js";

export type ResolutionResult = {
  resolved: boolean;
  status?: Extract<CommitmentStatus, "won" | "lost">;
  reason: "majority_approval" | "majority_rejection" | "all_votes_in" | "pending";
};

const majorityThreshold = (validatorCount: number): number => Math.floor(validatorCount / 2) + 1;

export const computeResolution = (
  votes: Pick<DbVote, "decision">[],
  validatorCount: number,
): ResolutionResult => {
  const approvals = votes.filter((vote) => vote.decision === "approve").length;
  const rejects = votes.filter((vote) => vote.decision === "reject").length;
  const threshold = majorityThreshold(validatorCount);

  if (approvals >= threshold) {
    return { resolved: true, status: "won", reason: "majority_approval" };
  }

  if (rejects >= threshold) {
    return { resolved: true, status: "lost", reason: "majority_rejection" };
  }

  if (votes.length >= validatorCount) {
    return {
      resolved: true,
      status: approvals > rejects ? "won" : "lost",
      reason: "all_votes_in",
    };
  }

  return { resolved: false, reason: "pending" };
};

export const shouldResolveEarly = (
  votes: Pick<DbVote, "decision">[],
  validatorCount: number,
): boolean => {
  const result = computeResolution(votes, validatorCount);
  return result.resolved && result.reason !== "all_votes_in";
};

export const buildCommitmentTimeline = (
  commitment: DbCommitment,
  proof: DbProofSubmission | null,
  votes: DbVote[],
): TimelineEventDto[] => {
  const events: TimelineEventDto[] = [
    {
      type: "created",
      at: commitment.created_at,
      label: "Commitment created",
    },
  ];

  if (proof) {
    events.push({
      type: "proof_submitted",
      at: proof.submitted_at,
      label: "Proof submitted",
    });
  }

  for (const vote of votes) {
    events.push({
      type: "vote_recorded",
      at: vote.voted_at,
      label: `Validator voted ${vote.decision}`,
    });
  }

  if (["won", "lost", "cancelled"].includes(commitment.status)) {
    events.push({
      type: "resolved",
      at: commitment.updated_at,
      label:
        commitment.escrowStatus === "released"
          ? "Stake returned"
          : commitment.escrowStatus === "forfeited"
            ? "Stake forfeited"
            : "Escrow unconfirmed",
    });
  }

  return events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
};

export const countVotesByDecision = (
  votes: Pick<DbVote, "decision">[],
): Record<VoteDecision, number> => ({
  approve: votes.filter((vote) => vote.decision === "approve").length,
  reject: votes.filter((vote) => vote.decision === "reject").length,
});
