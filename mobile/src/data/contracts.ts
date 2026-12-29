export type CommitmentStatus =
  | "active"
  | "awaiting_proof"
  | "awaiting_votes"
  | "won"
  | "lost"
  | "cancelled";

export type VoteDecision = "approve" | "reject";
export type CommitmentEnvironment = "devnet" | "localnet";
export type CommitmentEscrowMode = "mocked" | "spl_token";
export type ResolutionRule = "majority_approval";
export type ProofType = "screenshot";

export type UserDto = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
};

export type WalletDto = {
  publicKey: string;
  tokenBalance: number;
  solBalance: number | null;
  solUsdPrice: number;
  solUsdValue: number | null;
  environment: string;
};

export type CircleRole = "creator" | "validator" | "member";
export type CircleResolutionMode = "vote" | "deadline";

export type CircleMemberDto = {
  userId: string;
  role: CircleRole;
  hasDeposited: boolean;
  depositedAt: string | null;
};

export type CircleDto = {
  id: string;
  creatorUserId: string;
  title: string;
  description: string | null;
  stakeAmount: number;
  deadline: string;
  status: "funding";
  resolutionMode: CircleResolutionMode;
  onchainCircleAddress: string | null;
  onchainVaultAddress: string | null;
  chainSyncStatus: "pending" | "synced" | "failed";
  chainSyncError: string | null;
  createdAt: string;
  resolvedAt: string | null;
  members: CircleMemberDto[];
};

export type UserSummaryDto = {
  id: string;
  name: string;
  avatarUrl: string | null;
  walletAddress: string | null;
  createdAt: string;
};

export type CommitmentValidatorDto = {
  id: string;
  validatorId: string;
  createdAt: string;
  user?: UserSummaryDto;
};

export type ProofSubmissionDto = {
  id: string;
  commitmentId: string;
  imageUrl: string;
  note: string | null;
  submittedAt: string;
};

export type VoteDto = {
  id: string;
  commitmentId: string;
  validatorId: string;
  decision: VoteDecision;
  votedAt: string;
};

export type TimelineEventDto = {
  type: "created" | "proof_submitted" | "vote_recorded" | "resolved";
  at: string;
  label: string;
};

export type CommitmentDto = {
  id: string;
  circleId: string | null;
  creatorId: string;
  creator?: UserSummaryDto;
  title: string;
  description: string | null;
  stakeAmount: number;
  tokenSymbol: string;
  tokenMintAddress: string;
  environment: CommitmentEnvironment;
  deadline: string;
  proofType: ProofType;
  status: CommitmentStatus;
  escrowMode: CommitmentEscrowMode;
  escrowReference: string | null;
  resolutionRule: ResolutionRule;
  createdAt: string;
  updatedAt: string;
  validators: CommitmentValidatorDto[];
  proof: ProofSubmissionDto | null;
  votes: VoteDto[];
  timeline: TimelineEventDto[];
  escrow: {
    mode: CommitmentEscrowMode;
    reference: string | null;
    status: string;
    lockSignature: string | null;
    refundSignature: string | null;
  };
};

export type CurrentUserContext = {
  currentUser: UserDto;
  people: UserDto[];
};

export type CreateCircleInput = {
  title: string;
  description?: string | null;
};

export type CircleInviteDto = {
  inviteCode: string;
  shareLink: string;
};

export type InvitePreviewDto = {
  inviteCode: string;
  status: "pending" | "accepted";
  role: "validator" | "member";
  circle: {
    id: string;
    title: string;
    description: string | null;
  };
  inviter: {
    id: string;
    name: string;
  };
};

export type AcceptInviteDto = {
  joined: true;
  circleId: string;
  role: "validator" | "member";
};

export type ListCommitmentsFilters = {
  scope?: "creator" | "validator" | "all";
  status?: CommitmentStatus;
  circleId?: string;
};

export type CreateCommitmentInput = {
  circleId: string;
  title: string;
  description?: string | null;
  stakeAmount: number;
  tokenSymbol?: string;
  tokenMintAddress?: string;
  environment?: CommitmentEnvironment;
  deadline: string;
  proofType: ProofType;
  validatorIds?: string[];
  lockStake: boolean;
};

export type SubmitProofInput = {
  imageUrl: string;
  note?: string | null;
};

export type UploadProofImageInput = {
  dataUrl: string;
};

export type UploadProofImageResponse = {
  imageUrl: string;
  storagePath: string;
};

export type CastVoteInput = {
  decision: VoteDecision;
};

export type CreateCommitmentForm = {
  circleId: string;
  title: string;
  description: string;
  stakeAmount: string;
  deadline: string;
  validatorIds: string[];
};

export type UpdateCommitmentDetailsInput = {
  title: string;
  description: string;
  deadline: string;
};
