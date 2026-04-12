import type {
  CastVoteInput,
  CircleDto,
  CommitmentDto,
  CreateCircleInput,
  CreateCommitmentInput,
  CurrentUserContext,
  ListCommitmentsFilters,
  SubmitProofInput,
  WalletDto,
} from "./contracts";

export interface SessionGateway {
  getCurrentUserContext(): Promise<CurrentUserContext>;
}

export interface WalletGateway {
  getWallet(userId: string): Promise<WalletDto>;
}

export interface CirclesGateway {
  listCircles(userId: string): Promise<CircleDto[]>;
  getCircle(circleId: string): Promise<CircleDto>;
  createCircle(input: CreateCircleInput): Promise<CircleDto>;
}

export interface CommitmentsGateway {
  listCommitments(filters: ListCommitmentsFilters): Promise<CommitmentDto[]>;
  getCommitment(commitmentId: string): Promise<CommitmentDto>;
  createCommitment(input: CreateCommitmentInput): Promise<CommitmentDto>;
  submitProof(commitmentId: string, input: SubmitProofInput): Promise<CommitmentDto>;
  castVote(commitmentId: string, input: CastVoteInput): Promise<CommitmentDto>;
  resolveCommitment(commitmentId: string): Promise<CommitmentDto>;
}

export type DataSourceAdapter = {
  session: SessionGateway;
  wallet: WalletGateway;
  circles: CirclesGateway;
  commitments: CommitmentsGateway;
};
