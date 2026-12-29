import { AppError, badRequest, conflict, forbidden, internal, notFound } from "../../lib/errors.js";
import { chainService } from "../chain/chain.service.js";
import { findWalletByUserId } from "../wallets/wallets.repo.js";
import {
  createCircle,
  deleteCircleById,
  findCircleById,
  findCirclesByIds,
  updateCircleChainAddresses,
  updateCircleChainSyncStatus,
} from "./circles.repo.js";
import {
  createCircleMembers,
  findCircleIdsByUserId,
  findCircleMembersByCircleId,
  findCircleMembersByCircleIds,
} from "./circle-members.repo.js";
import { findUsersByIds } from "../users/users.repo.js";
import type {
  CircleDto,
  CircleMemberDto,
  CreateCircleBody,
  DbCircle,
  DbCircleMember,
  GetCircleResponse,
  ListCirclesResponse,
} from "./circles.types.js";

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
  chainSyncStatus: circle.chain_sync_status,
  chainSyncError: circle.chain_sync_error,
  createdAt: circle.created_at,
  resolvedAt: circle.resolved_at,
  members: members.map(toMemberDto),
});

const validateCreateCircleBusinessRules = (input: CreateCircleBody) => {
  if (input.members?.length) throw badRequest("Members must join by invitation");
  const memberUserIds = input.members?.map((member) => member.userId) ?? [];
  const uniqueMemberUserIds = new Set(memberUserIds);

  if (uniqueMemberUserIds.size !== memberUserIds.length) {
    throw conflict("A user cannot appear twice in the same circle");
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
  creatorUserId: string,
): Promise<GetCircleResponse> => {
  validateCreateCircleBusinessRules(input);
  await assertUsersExist([
    creatorUserId,
    ...(input.members?.map((member) => member.userId) ?? []),
  ]);

  if (input.members?.some((member) => member.userId === creatorUserId)) {
    throw badRequest("Creator should not be repeated in invited members", {
      creatorUserId,
    });
  }

  let circle: DbCircle | null = null;

  try {
    circle = await createCircle({
      ...input,
      creatorUserId,
    });

    const members = await createCircleMembers(
      [
        {
          userId: creatorUserId,
          role: "creator" as const,
        },
        ...(input.members ?? []),
      ].map((member) => ({
        circleId: circle!.id,
        userId: member.userId,
        role: member.role,
      })),
    );

    try {
      const creatorWallet = await findWalletByUserId(creatorUserId);
      if (!creatorWallet) {
        throw notFound("Creator wallet not found", { creatorUserId });
      }

      const chainRecord = await chainService.createCircleRecord({
        circleId: circle.id,
        creatorWalletAddress: creatorWallet.public_key,
      });
      circle = await updateCircleChainAddresses(circle.id, {
        onchainCircleAddress: chainRecord.circleAddress,
        onchainVaultAddress: chainRecord.vaultAddress,
        chainSyncStatus: "synced",
      });
    } catch (chainError) {
      circle = await updateCircleChainSyncStatus(circle.id, {
        chainSyncStatus: "failed",
        chainSyncError:
          "Circle vault setup failed",
      });
    }

    return { circle: toCircleDto(circle, members) };
  } catch (error) {
    if (circle) {
      await deleteCircleById(circle.id);
    }

    if (error instanceof AppError) {
      throw error;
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

export const getCircleById = async (
  circleId: string,
  userId: string,
): Promise<GetCircleResponse> => {
  const circle = await findCircleById(circleId);

  if (!circle) {
    throw notFound("Circle not found", { circleId });
  }

  const members = await findCircleMembersByCircleId(circle.id);
  if (!members.some((member) => member.user_id === userId)) {
    throw forbidden("Only circle members can view this circle", { circleId });
  }

  return { circle: toCircleDto(circle, members) };
};
