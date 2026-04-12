import { OB } from "../theme/obsidian";
import type { CircleDto, CommitmentDto, CommitmentStatus, UserDto } from "./contracts";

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

export const formatProofTypeLabel = (proofType: string): string =>
  proofType
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

/** Mirrors backend `computeResolution` so UI matches outcomes even if DB status lags. */
export const getEffectiveCommitmentStatus = (commitment: CommitmentDto): CommitmentStatus => {
  if (commitment.status !== "awaiting_votes") {
    return commitment.status;
  }

  const { votes, validators } = commitment;
  const validatorCount = validators.length;
  const approvals = votes.filter((vote) => vote.decision === "approve").length;
  const rejects = votes.filter((vote) => vote.decision === "reject").length;
  const threshold = Math.floor(validatorCount / 2) + 1;

  if (approvals >= threshold) {
    return "won";
  }

  if (rejects >= threshold) {
    return "lost";
  }

  if (votes.length >= validatorCount) {
    return approvals > rejects ? "won" : "lost";
  }

  return commitment.status;
};

export const getCommitmentStatusPresentation = (commitment: CommitmentDto) => {
  const status = getEffectiveCommitmentStatus(commitment);
  switch (status) {
    case "awaiting_proof":
      return { label: "Proof Due", variant: "amber" as const, accentColor: OB.warning };
    case "awaiting_votes":
      return { label: "Voting Open", variant: "amber" as const, accentColor: OB.warning };
    case "won":
      return { label: "Complete", variant: "green" as const, accentColor: OB.accent };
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
    getEffectiveCommitmentStatus(commitment) === "awaiting_votes" &&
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
    ["active", "awaiting_proof", "awaiting_votes"].includes(getEffectiveCommitmentStatus(commitment)),
  ),
  resolved: commitments.filter((commitment) =>
    ["won", "lost", "cancelled"].includes(getEffectiveCommitmentStatus(commitment)),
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
  getEffectiveCommitmentStatus(commitment) === "awaiting_votes" &&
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
    ["won", "lost", "cancelled"].includes(getEffectiveCommitmentStatus(commitment)),
  );
  const wins = created.filter((commitment) => getEffectiveCommitmentStatus(commitment) === "won").length;
  const active = created.filter((commitment) =>
    ["active", "awaiting_proof", "awaiting_votes"].includes(getEffectiveCommitmentStatus(commitment)),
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

export type AppNotification = {
  id: string;
  at: string;
  title: string;
  body: string;
  emphasis?: "accent" | "warning" | "danger" | "muted";
};

const getTimelineLabel = (commitment: CommitmentDto, type: string) => {
  switch (type) {
    case "created":
      return `Pact created: ${commitment.title}`;
    case "proof_submitted":
      return `Proof submitted for ${commitment.title}`;
    case "vote_recorded":
      return `Vote activity on ${commitment.title}`;
    case "resolved":
      return `Pact resolved: ${commitment.title}`;
    default:
      return commitment.title;
  }
};

export const formatNotificationTime = (timestamp: string): string => {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.max(1, Math.round(diff / (1000 * 60)));

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.round(hours / 24);
  return `${days}d ago`;
};

export const getNotifications = (
  commitments: CommitmentDto[],
  circles: CircleDto[],
  people: UserDto[],
  currentUserId: string,
): AppNotification[] => {
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const notifications: AppNotification[] = [];

  for (const commitment of commitments) {
    const isCreator = commitment.creatorId === currentUserId;
    const isValidator = commitment.validators.some(
      (validator) => validator.validatorId === currentUserId,
    );

    if (!isCreator && !isValidator) {
      continue;
    }

    if (isCreator && commitment.status === "awaiting_proof") {
      notifications.push({
        id: `${commitment.id}-proof-needed`,
        at: commitment.updatedAt,
        title: "Proof needed",
        body: `Submit proof for ${commitment.title} before ${formatDeadline(commitment.deadline)}.`,
        emphasis: "warning",
      });
    }

    if (isValidator && canVoteOnCommitment(commitment, currentUserId)) {
      const creatorName =
        peopleById.get(commitment.creatorId)?.name ??
        commitment.creator?.name ??
        "A circle member";
      notifications.push({
        id: `${commitment.id}-vote-needed-${currentUserId}`,
        at: commitment.updatedAt,
        title: "Vote requested",
        body: `${creatorName} is waiting for your decision on ${commitment.title}.`,
        emphasis: "warning",
      });
    }

    for (const event of commitment.timeline) {
      notifications.push({
        id: `${commitment.id}-${event.type}-${event.at}`,
        at: event.at,
        title: getTimelineLabel(commitment, event.type),
        body: event.label,
        emphasis:
          event.type === "resolved"
            ? getEffectiveCommitmentStatus(commitment) === "lost"
              ? "danger"
              : "accent"
            : event.type === "proof_submitted"
              ? "warning"
              : "muted",
      });
    }
  }

  for (const circle of circles) {
    const isMember = circle.members.some((member) => member.userId === currentUserId);
    if (!isMember) {
      continue;
    }

    notifications.push({
      id: `${circle.id}-created`,
      at: circle.createdAt,
      title: `Circle ready: ${circle.title}`,
      body:
        circle.chainSyncStatus === "synced"
          ? "Circle wallet is synced and ready for new pacts."
          : circle.chainSyncError ?? "Circle wallet setup is still syncing.",
      emphasis:
        circle.chainSyncStatus === "failed"
          ? "danger"
          : circle.chainSyncStatus === "pending"
            ? "warning"
            : "accent",
    });
  }

  return notifications.sort((left, right) => right.at.localeCompare(left.at));
};

export type CircleLeaderboardEntry = {
  userId: string;
  name: string;
  role: string;
  score: number;
  wins: number;
  losses: number;
  active: number;
  validations: number;
  totalStaked: number;
};

export const getCircleLeaderboard = (
  circle: CircleDto,
  commitments: CommitmentDto[],
  people: UserDto[],
): CircleLeaderboardEntry[] => {
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const circleCommitments = commitments.filter((commitment) => commitment.circleId === circle.id);

  return circle.members
    .map((member) => {
      const person = peopleById.get(member.userId);
      const created = circleCommitments.filter((commitment) => commitment.creatorId === member.userId);
      const validating = circleCommitments.filter((commitment) =>
        commitment.validators.some((validator) => validator.validatorId === member.userId),
      );
      const wins = created.filter((commitment) => getEffectiveCommitmentStatus(commitment) === "won").length;
      const losses = created.filter((commitment) => getEffectiveCommitmentStatus(commitment) === "lost").length;
      const active = created.filter((commitment) =>
        ["active", "awaiting_proof", "awaiting_votes"].includes(getEffectiveCommitmentStatus(commitment)),
      ).length;
      const validations = validating.filter((commitment) =>
        commitment.votes.some((vote) => vote.validatorId === member.userId),
      ).length;
      const totalStaked = created.reduce((sum, commitment) => sum + commitment.stakeAmount, 0);

      return {
        userId: member.userId,
        name: person?.name ?? "Unknown member",
        role: member.role,
        score: wins * 5 + validations * 2 + active - losses * 2,
        wins,
        losses,
        active,
        validations,
        totalStaked,
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      if (right.wins !== left.wins) {
        return right.wins - left.wins;
      }
      return left.name.localeCompare(right.name);
    });
};
