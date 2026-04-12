import { z } from "zod";

import { invitedCircleRoleSchema, type InvitedCircleRole } from "../circles/circles.types.js";

export const inviteCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^PACT-[A-Z0-9]{4}$/, "Invite code must look like PACT-AB12");

export const createCircleInviteParamsSchema = z.object({
  circleId: z.string().uuid(),
});

export const createCircleInviteBodySchema = z.object({
  inviterUserId: z.string().uuid(),
  role: invitedCircleRoleSchema,
});

export const inviteCodeParamsSchema = z.object({
  code: inviteCodeSchema,
});

export const acceptCircleInviteBodySchema = z.object({
  userId: z.string().uuid(),
});

export type CreateCircleInviteParams = z.infer<typeof createCircleInviteParamsSchema>;
export type CreateCircleInviteBody = z.infer<typeof createCircleInviteBodySchema>;
export type InviteCodeParams = z.infer<typeof inviteCodeParamsSchema>;
export type AcceptCircleInviteBody = z.infer<typeof acceptCircleInviteBodySchema>;

export type CircleInviteStatus = "pending" | "accepted";

export type DbCircleInvite = {
  id: string;
  circle_id: string;
  inviter_user_id: string;
  invite_code: string;
  role: InvitedCircleRole;
  status: CircleInviteStatus;
  invitee_user_id: string | null;
  created_at: string;
  accepted_at: string | null;
};

export type CreateCircleInviteResponse = {
  inviteId: string;
  inviteCode: string;
  shareLink: string;
};

export type GetCircleInviteResponse = {
  inviteCode: string;
  status: CircleInviteStatus;
  role: InvitedCircleRole;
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

export type AcceptCircleInviteResponse = {
  joined: true;
  circleId: string;
  role: InvitedCircleRole;
};

