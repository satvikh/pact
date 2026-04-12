import { z } from "zod";

export const circleRoleSchema = z.enum(["creator", "validator", "member"]);
export const invitedCircleRoleSchema = z.enum(["validator", "member"]);
export const circleResolutionModeSchema = z.enum(["vote", "deadline"]);

export const createCircleBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  stakeAmount: z.number().positive().optional(),
  deadline: z.string().datetime().optional(),
  resolutionMode: circleResolutionModeSchema.optional(),
  members: z
    .array(
      z.object({
        userId: z.string().uuid(),
        role: invitedCircleRoleSchema,
      }),
    )
    .max(23)
    .optional(),
});

export const getCircleParamsSchema = z.object({
  circleId: z.string().uuid(),
});

export type CircleRole = z.infer<typeof circleRoleSchema>;
export type InvitedCircleRole = z.infer<typeof invitedCircleRoleSchema>;
export type CircleResolutionMode = z.infer<typeof circleResolutionModeSchema>;
export type CreateCircleBody = z.infer<typeof createCircleBodySchema>;
export type GetCircleParams = z.infer<typeof getCircleParamsSchema>;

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

export type CreateCircleResponse = {
  circle: CircleDto;
};

export type ListCirclesResponse = {
  circles: CircleDto[];
};

export type GetCircleResponse = {
  circle: CircleDto;
};

export type DbCircle = {
  id: string;
  creator_user_id: string;
  title: string;
  description: string | null;
  stake_amount: number | string;
  deadline: string;
  status: "funding";
  resolution_mode: CircleResolutionMode;
  onchain_circle_address: string | null;
  onchain_vault_address: string | null;
  chain_sync_status: "pending" | "synced" | "failed";
  chain_sync_error: string | null;
  created_at: string;
  resolved_at: string | null;
};

export type DbCircleMember = {
  id: string;
  circle_id: string;
  user_id: string;
  role: CircleRole;
  has_deposited: boolean;
  deposited_at: string | null;
  created_at: string;
};
