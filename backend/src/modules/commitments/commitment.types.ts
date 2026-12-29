import { z } from "zod";

import { env } from "../../lib/env.js";

export const commitmentStatusSchema = z.enum([
  "active",
  "awaiting_proof",
  "awaiting_votes",
  "won",
  "lost",
  "cancelled",
]);
export const voteDecisionSchema = z.enum(["approve", "reject"]);
export const environmentSchema = z.enum(["devnet", "localnet"]);
export const escrowModeSchema = z.enum(["mocked", "spl_token"]);
export const resolutionRuleSchema = z.literal("majority_approval");
export const proofTypeSchema = z.literal("screenshot");
export const commitmentListScopeSchema = z.enum(["creator", "validator", "all"]);

export const createCommitmentBodySchema = z.object({
  circleId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  stakeAmount: z
    .number()
    .min(0.000001)
    .max(env.MAX_DEMO_STAKE_AMOUNT)
    .refine((value) => Number(value.toFixed(6)) === value, "At most six decimal places"),
  tokenSymbol: z.literal(env.TOKEN_SYMBOL).default(env.TOKEN_SYMBOL),
  tokenMintAddress: z
    .string()
    .refine((address) => address === env.SOLANA_DEMO_TOKEN_MINT)
    .default(() => env.SOLANA_DEMO_TOKEN_MINT),
  environment: environmentSchema.default(env.SOLANA_ENVIRONMENT),
  deadline: z.string().datetime(),
  proofType: proofTypeSchema.default("screenshot"),
  validatorIds: z.array(z.string().uuid()).min(1).max(23).optional(),
  lockStake: z.literal(true).default(true),
});

export const listCommitmentsQuerySchema = z.object({
  scope: commitmentListScopeSchema.default("all"),
  status: commitmentStatusSchema.optional(),
  circleId: z.string().uuid().optional(),
});

export const commitmentIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const submitProofBodySchema = z.object({
  imageUrl: z.string().trim().max(100),
  note: z.string().trim().max(1000).nullable().optional(),
});

export const uploadProofImageBodySchema = z.object({
  dataUrl: z.string().trim().min(1),
});

export const castVoteBodySchema = z.object({
  decision: voteDecisionSchema,
});

export type CommitmentStatus = z.infer<typeof commitmentStatusSchema>;
export type VoteDecision = z.infer<typeof voteDecisionSchema>;
export type CommitmentEnvironment = z.infer<typeof environmentSchema>;
export type CommitmentEscrowMode = z.infer<typeof escrowModeSchema>;
export type ResolutionRule = z.infer<typeof resolutionRuleSchema>;
export type ProofType = z.infer<typeof proofTypeSchema>;
export type CommitmentListScope = z.infer<typeof commitmentListScopeSchema>;
export type CreateCommitmentBody = z.infer<typeof createCommitmentBodySchema>;
export type CreateCommitmentInput = Omit<CreateCommitmentBody, "validatorIds"> & {
  creatorId: string;
  validatorIds: string[];
};
export type ListCommitmentsQuery = z.infer<typeof listCommitmentsQuerySchema>;
export type CommitmentIdParams = z.infer<typeof commitmentIdParamsSchema>;
export type SubmitProofBody = z.infer<typeof submitProofBodySchema>;
export type UploadProofImageBody = z.infer<typeof uploadProofImageBodySchema>;
export type CastVoteBody = z.infer<typeof castVoteBodySchema>;

export type UploadProofImageResponse = {
  imageUrl: string;
  storagePath: string;
};

export type DbCommitment = {
  id: string;
  circle_id: string | null;
  creator_id: string;
  title: string;
  description: string | null;
  stake_amount: number | string;
  token_symbol: string;
  token_mint_address: string;
  environment: CommitmentEnvironment;
  deadline: string;
  proof_type: ProofType;
  status: CommitmentStatus;
  escrowStatus?: string;
  pending?: "lock" | "won" | "cancelled" | null;
  lock_signature?: string | null;
  refund_signature?: string | null;
  escrow_mode: CommitmentEscrowMode;
  escrow_reference: string | null;
  resolution_rule: ResolutionRule;
  created_at: string;
  updated_at: string;
};

export type DbCommitmentValidator = {
  id: string;
  commitment_id: string;
  validator_id: string;
  created_at: string;
};

export type DbProofSubmission = {
  id: string;
  commitment_id: string;
  image_url: string;
  note: string | null;
  submitted_at: string;
};

export type DbVote = {
  id: string;
  commitment_id: string;
  validator_id: string;
  decision: VoteDecision;
  voted_at: string;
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
    lockSignature?: string | null;
    refundSignature?: string | null;
    reference: string | null;
    status: string;
  };
};

export type GetCommitmentResponse = {
  commitment: CommitmentDto;
};

export type ListCommitmentsResponse = {
  commitments: CommitmentDto[];
};
