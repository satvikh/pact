import { OB } from "../theme/obsidian";
import type { CommitmentDto, UserDto } from "./contracts";

export const formatCurrency = (amount: number): string => `$${amount.toFixed(2)}`;

export const formatSolBalance = (amount: number | null): string => {
  if (amount === null) {
    return "SOL unavailable";
  }

  return `${amount.toFixed(4)} SOL`;
};

export const formatWalletAddress = (publicKey: string): string =>
  publicKey.length <= 10 ? publicKey : `${publicKey.slice(0, 4)}...${publicKey.slice(-4)}`;

export const getAvatarLetter = (name: string): string => name.trim().charAt(0).toUpperCase();

export const getUserName = (user: Pick<UserDto, "name"> | null | undefined): string =>
  user?.name ?? "Unknown";

export const formatDeadline = (deadline: string): string => {
  const diff = new Date(deadline).getTime() - Date.now();
  const hours = Math.round(diff / (1000 * 60 * 60));

  if (hours < 0) {
    const overdueHours = Math.abs(hours);
    if (overdueHours >= 24) {
      return `${Math.round(overdueHours / 24)}d overdue`;
    }
    return `${overdueHours}h overdue`;
  }

  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h left` : `${days}d left`;
  }

  return `${hours}h left`;
};

export const getCommitmentStatusPresentation = (status: CommitmentDto["status"]) => {
  switch (status) {
    case "awaiting_proof":
      return { label: "Proof Due", variant: "amber" as const, accentColor: OB.warning };
    case "awaiting_votes":
      return { label: "Voting Open", variant: "amber" as const, accentColor: OB.warning };
    case "won":
      return { label: "Won", variant: "green" as const, accentColor: OB.accent };
    case "lost":
      return { label: "Lost", variant: "red" as const, accentColor: OB.danger };
    case "cancelled":
      return { label: "Cancelled", variant: "muted" as const, accentColor: OB.textMuted };
    default:
      return { label: "Active", variant: "green" as const, accentColor: OB.accent };
  }
};

export const countApprovals = (commitment: CommitmentDto): number =>
  commitment.votes.filter((vote) => vote.decision === "approve").length;

export const countRejections = (commitment: CommitmentDto): number =>
  commitment.votes.filter((vote) => vote.decision === "reject").length;

export const hasUserVoted = (commitment: CommitmentDto, userId: string): boolean =>
  commitment.votes.some((vote) => vote.validatorId === userId);

export const isValidatorForCommitment = (commitment: CommitmentDto, userId: string): boolean =>
  commitment.validators.some((validator) => validator.validatorId === userId);

export const requiresAction = (commitment: CommitmentDto, userId: string): boolean => {
  if (commitment.creatorId === userId && commitment.status === "awaiting_proof") {
    return true;
  }

  return (
    commitment.status === "awaiting_votes" &&
    isValidatorForCommitment(commitment, userId) &&
    !hasUserVoted(commitment, userId)
  );
};

export const groupCommitmentsForDashboard = (
  commitments: CommitmentDto[],
  userId: string,
) => ({
  actionRequired: commitments.filter((commitment) => requiresAction(commitment, userId)),
  active: commitments.filter((commitment) =>
    ["active", "awaiting_proof", "awaiting_votes"].includes(commitment.status),
  ),
  resolved: commitments.filter((commitment) =>
    ["won", "lost", "cancelled"].includes(commitment.status),
  ),
});

export const getValidatorStatus = (
  commitment: CommitmentDto,
  validatorId: string,
): "pending" | "approved" | "rejected" => {
  const vote = commitment.votes.find((entry) => entry.validatorId === validatorId);
  if (!vote) {
    return "pending";
  }
  return vote.decision === "approve" ? "approved" : "rejected";
};

export const canSubmitProof = (commitment: CommitmentDto, userId: string): boolean =>
  commitment.creatorId === userId && commitment.status === "awaiting_proof" && !commitment.proof;

export const canVoteOnCommitment = (commitment: CommitmentDto, userId: string): boolean =>
  commitment.status === "awaiting_votes" &&
  isValidatorForCommitment(commitment, userId) &&
  !hasUserVoted(commitment, userId);

export const getAvailableValidators = (people: UserDto[], currentUserId: string): UserDto[] =>
  people.filter((person) => person.id !== currentUserId);

export const canEditCommitment = (commitment: CommitmentDto, userId: string): boolean =>
  commitment.creatorId === userId &&
  !commitment.proof &&
  ["active", "awaiting_proof"].includes(commitment.status);

export const getProfileStats = (commitments: CommitmentDto[], userId: string) => {
  const created = commitments.filter((commitment) => commitment.creatorId === userId);
  const validating = commitments.filter((commitment) =>
    commitment.validators.some((validator) => validator.validatorId === userId),
  );
  const resolved = created.filter((commitment) =>
    ["won", "lost", "cancelled"].includes(commitment.status),
  );
  const wins = created.filter((commitment) => commitment.status === "won").length;
  const active = created.filter((commitment) =>
    ["active", "awaiting_proof", "awaiting_votes"].includes(commitment.status),
  ).length;
  const totalStaked = created.reduce((sum, commitment) => sum + commitment.stakeAmount, 0);

  return {
    active,
    created: created.length,
    resolved: resolved.length,
    validating: validating.length,
    wins,
    winRate: resolved.length > 0 ? Math.round((wins / resolved.length) * 100) : 0,
    totalStaked,
  };
};
