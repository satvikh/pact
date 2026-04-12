import { badRequest, conflict, forbidden, internal, notFound } from "../../lib/errors.js";
import { env } from "../../lib/env.js";
import {
  createCircleMember,
  findCircleMemberByCircleIdAndUserId,
  findCircleMembersByCircleId,
} from "../circles/circle-members.repo.js";
import { findCircleById } from "../circles/circles.repo.js";
import { findUsersByIds } from "../users/users.repo.js";
import {
  createCircleInvite,
  createCircleInviteAcceptance,
  findPendingCircleInvite,
  findCircleInvitePreviewByCode,
  type CircleInviteWithPreview,
} from "./invites.repo.js";
import type {
  AcceptCircleInviteResponse,
  CreateCircleInviteBody,
  CreateCircleInviteResponse,
  GetCircleInviteResponse,
} from "./invites.types.js";

const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const INVITE_CODE_LENGTH = 4;
const INVITE_CODE_MAX_ATTEMPTS = 5;
const MAX_CIRCLE_MEMBERS = 24;

const buildShareLink = (inviteCode: string) =>
  `${env.FRONTEND_BASE_URL.replace(/\/+$/, "")}/invite/${encodeURIComponent(inviteCode)}`;

const generateInviteCode = () => {
  let code = "";

  for (let index = 0; index < INVITE_CODE_LENGTH; index += 1) {
    code += INVITE_CODE_ALPHABET[Math.floor(Math.random() * INVITE_CODE_ALPHABET.length)];
  }

  return `PACT-${code}`;
};

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "23505";

const assertUsersExist = async (userIds: string[]) => {
  const uniqueUserIds = [...new Set(userIds)];
  const users = await findUsersByIds(uniqueUserIds);
  const foundUserIds = new Set(users.map((user) => user.id));
  const missingUserIds = uniqueUserIds.filter((userId) => !foundUserIds.has(userId));

  if (missingUserIds.length > 0) {
    throw notFound("One or more users do not exist", { missingUserIds });
  }
};

const assertCircleHasRoom = async (circleId: string) => {
  const members = await findCircleMembersByCircleId(circleId);

  if (members.length >= MAX_CIRCLE_MEMBERS) {
    throw conflict("Circle is already at the maximum member count", {
      circleId,
      maxMembers: MAX_CIRCLE_MEMBERS,
    });
  }
};

const toInvitePreview = (invite: CircleInviteWithPreview): GetCircleInviteResponse => {
  if (!invite.circles || !invite.users) {
    throw internal("Invite preview is missing related data", { inviteId: invite.id });
  }

  return {
    inviteCode: invite.invite_code,
    status: invite.status,
    role: invite.role,
    circle: {
      id: invite.circles.id,
      title: invite.circles.title,
      description: invite.circles.description,
    },
    inviter: {
      id: invite.users.id,
      name: invite.users.name,
    },
  };
};

export const createInviteForCircle = async (
  circleId: string,
  input: CreateCircleInviteBody,
  inviterUserId: string,
): Promise<CreateCircleInviteResponse> => {
  const circle = await findCircleById(circleId);

  if (!circle) {
    throw notFound("Circle not found", { circleId });
  }

  await assertUsersExist([inviterUserId]);

  const inviterMembership = await findCircleMemberByCircleIdAndUserId(
    circleId,
    inviterUserId,
  );
  const inviterIsMember = circle.creator_user_id === inviterUserId || Boolean(inviterMembership);

  if (!inviterIsMember) {
    throw forbidden("Only circle members can create invites", { circleId });
  }

  await assertCircleHasRoom(circleId);

  const existingInvite = await findPendingCircleInvite({ circleId, role: input.role });
  if (existingInvite) {
      return {
        inviteId: existingInvite.id,
        inviteCode: existingInvite.invite_code,
        shareLink: buildShareLink(existingInvite.invite_code),
      };
  }

  for (let attempt = 1; attempt <= INVITE_CODE_MAX_ATTEMPTS; attempt += 1) {
    const inviteCode = generateInviteCode();

    try {
      const invite = await createCircleInvite({
        circleId,
        inviterUserId,
        inviteCode,
        role: input.role,
      });

      return {
        inviteId: invite.id,
        inviteCode: invite.invite_code,
        shareLink: buildShareLink(invite.invite_code),
      };
    } catch (error) {
      if (isUniqueViolation(error) && attempt < INVITE_CODE_MAX_ATTEMPTS) {
        continue;
      }

      throw internal("Could not create circle invite", {
        cause: error instanceof Error ? error.message : String(error),
      });
    }
  }

  throw internal("Could not create a unique invite code");
};

export const getInvitePreview = async (
  inviteCode: string,
): Promise<GetCircleInviteResponse> => {
  const invite = await findCircleInvitePreviewByCode(inviteCode);

  if (!invite) {
    throw notFound("Invite not found", { inviteCode });
  }

  if (invite.status === "accepted") {
    throw conflict("Invite has already been accepted", { inviteCode });
  }

  return toInvitePreview(invite);
};

export const acceptInvite = async (
  inviteCode: string,
  userId: string,
): Promise<AcceptCircleInviteResponse> => {
  const invite = await findCircleInvitePreviewByCode(inviteCode);

  if (!invite) {
    throw notFound("Invite not found", { inviteCode });
  }

  if (invite.inviter_user_id === userId) {
    throw badRequest("Inviter cannot accept their own invite", { inviteCode, userId });
  }

  await assertUsersExist([userId]);

  const existingMembership = await findCircleMemberByCircleIdAndUserId(invite.circle_id, userId);

  if (existingMembership) {
    throw conflict("User is already a member of this circle", {
      circleId: invite.circle_id,
      userId,
    });
  }

  await assertCircleHasRoom(invite.circle_id);

  try {
    await createCircleMember({
      circleId: invite.circle_id,
      userId,
      role: invite.role,
    });
    await createCircleInviteAcceptance({
      inviteId: invite.id,
      circleId: invite.circle_id,
      userId,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw conflict("User is already a member of this circle", {
        circleId: invite.circle_id,
        userId,
      });
    }

    throw internal("Could not add user to circle", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }

  return {
    joined: true,
    circleId: invite.circle_id,
    role: invite.role,
  };
};
