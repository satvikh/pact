import { badRequest, conflict, internal, notFound } from "../lib/errors.js";
import {
  createCircle,
  deleteCircleById,
  findCircleById,
  findCirclesByIds,
} from "../repositories/circle.repo.js";
import {
  createCircleMembers,
  findCircleIdsByUserId,
  findCircleMembersByCircleId,
  findCircleMembersByCircleIds,
} from "../repositories/circleMember.repo.js";
import { findUsersByIds } from "../repositories/user.repo.js";
import type {
  CircleDto,
  CircleMemberDto,
  CreateCircleBody,
  DbCircle,
  DbCircleMember,
  GetCircleResponse,
  ListCirclesResponse,
} from "../types/circle.js";

const toMemberDto = (member: DbCircleMember): CircleMemberDto => ({
  userId: member.user_id,
  role: member.role,
  hasDeposited: member.has_deposited,
  depositedAt: member.deposited_at,
});

const toCircleDto = (circle: DbCircle, members: DbCircleMember[]): CircleDto => ({
  id: circle.id,
  creatorUserId: circle.creator_user_id,
  title: circle.title,
  description: circle.description,
  stakeAmount: Number(circle.stake_amount),
  deadline: circle.deadline,
  status: circle.status,
  resolutionMode: circle.resolution_mode,
  onchainCircleAddress: circle.onchain_circle_address,
  onchainVaultAddress: circle.onchain_vault_address,
  createdAt: circle.created_at,
  resolvedAt: circle.resolved_at,
  members: members.map(toMemberDto),
});

const validateCreateCircleBusinessRules = (input: CreateCircleBody) => {
  const memberUserIds = input.members.map((member) => member.userId);
  const uniqueMemberUserIds = new Set(memberUserIds);

  if (!uniqueMemberUserIds.has(input.creatorUserId)) {
    throw badRequest("Members must include the creatorUserId", {
      creatorUserId: input.creatorUserId,
    });
  }

  if (uniqueMemberUserIds.size !== memberUserIds.length) {
    throw conflict("A user cannot appear twice in the same circle");
  }

  const creatorRoleMembers = input.members.filter((member) => member.role === "creator");

  if (creatorRoleMembers.length !== 1) {
    throw badRequest("Members must include exactly one creator role");
  }

  if (creatorRoleMembers[0]?.userId !== input.creatorUserId) {
    throw badRequest("The creator role must belong to creatorUserId", {
      creatorUserId: input.creatorUserId,
    });
  }
};

const assertUsersExist = async (userIds: string[]) => {
  const uniqueUserIds = [...new Set(userIds)];
  const users = await findUsersByIds(uniqueUserIds);
  const foundUserIds = new Set(users.map((user) => user.id));
  const missingUserIds = uniqueUserIds.filter((userId) => !foundUserIds.has(userId));

  if (missingUserIds.length > 0) {
    throw notFound("One or more users do not exist", { missingUserIds });
  }
};

export const createCircleWithMembers = async (
  input: CreateCircleBody,
): Promise<GetCircleResponse> => {
  validateCreateCircleBusinessRules(input);
  await assertUsersExist([
    input.creatorUserId,
    ...input.members.map((member) => member.userId),
  ]);

  let circle: DbCircle | null = null;

  try {
    circle = await createCircle(input);
    const members = await createCircleMembers(
      input.members.map((member) => ({
        circleId: circle!.id,
        userId: member.userId,
        role: member.role,
      })),
    );

    return { circle: toCircleDto(circle, members) };
  } catch (error) {
    if (circle) {
      await deleteCircleById(circle.id);
    }

    throw internal("Could not create circle", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};

export const listCirclesForUser = async (
  userId: string,
): Promise<ListCirclesResponse> => {
  await assertUsersExist([userId]);

  const circleIds = await findCircleIdsByUserId(userId);
  const circles = await findCirclesByIds(circleIds);
  const members = await findCircleMembersByCircleIds(circles.map((circle) => circle.id));
  const membersByCircleId = new Map<string, DbCircleMember[]>();

  for (const member of members) {
    const existingMembers = membersByCircleId.get(member.circle_id) ?? [];
    existingMembers.push(member);
    membersByCircleId.set(member.circle_id, existingMembers);
  }

  return {
    circles: circles.map((circle) =>
      toCircleDto(circle, membersByCircleId.get(circle.id) ?? []),
    ),
  };
};

export const getCircleById = async (circleId: string): Promise<GetCircleResponse> => {
  const circle = await findCircleById(circleId);

  if (!circle) {
    throw notFound("Circle not found", { circleId });
  }

  const members = await findCircleMembersByCircleId(circle.id);

  return { circle: toCircleDto(circle, members) };
};
