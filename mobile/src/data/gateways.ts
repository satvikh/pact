import type {
  CastVoteInput,
  CircleDto,
  AcceptInviteDto,
  CommitmentDto,
  CreateCircleInput,
  CreateCommitmentInput,
  CurrentUserContext,
  CircleInviteDto,
  InvitePreviewDto,
  ListCommitmentsFilters,
  SubmitProofInput,
  UploadProofImageInput,
  UploadProofImageResponse,
  WalletDto,
} from "./contracts";

export interface SessionGateway {
  getCurrentUserContext(): Promise<CurrentUserContext>;
}

export interface WalletGateway {
  getWallet(): Promise<WalletDto>;
}

export interface CirclesGateway {
  listCircles(): Promise<CircleDto[]>;
  getCircle(circleId: string): Promise<CircleDto>;
  createCircle(input: CreateCircleInput): Promise<CircleDto>;
  createInvite(circleId: string): Promise<CircleInviteDto>;
  getInvitePreview(code: string): Promise<InvitePreviewDto>;
  acceptInvite(code: string): Promise<AcceptInviteDto>;
}

export interface CommitmentsGateway {
  listCommitments(filters: ListCommitmentsFilters): Promise<CommitmentDto[]>;
  getCommitment(commitmentId: string): Promise<CommitmentDto>;
  createCommitment(input: CreateCommitmentInput): Promise<CommitmentDto>;
  uploadProofImage(
    commitmentId: string,
    input: UploadProofImageInput,
  ): Promise<UploadProofImageResponse>;
  submitProof(commitmentId: string, input: SubmitProofInput): Promise<CommitmentDto>;
  castVote(commitmentId: string, input: CastVoteInput): Promise<CommitmentDto>;
  changeCommitment(id:string,action:"edit"|"cancel",input?:object): Promise<CommitmentDto>;
  resolveCommitment(commitmentId: string): Promise<CommitmentDto>;
}

export type DataSourceAdapter = {
  session: SessionGateway;
  wallet: WalletGateway;
  circles: CirclesGateway;
  commitments: CommitmentsGateway;
};
