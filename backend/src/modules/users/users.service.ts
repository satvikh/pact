import { chainService } from "../chain/chain.service.js";
import { internal, notFound } from "../../lib/errors.js";
import { createUser, findUserByEmail, findUsersByIds } from "./users.repo.js";
import { findWalletByUserId } from "../wallets/wallets.repo.js";
import { createWalletForUser } from "../wallets/wallets.service.js";
import type {
  BootstrapUserBody,
  BootstrapUserResponse,
  DbUser,
  GetUserWalletResponse,
  UserDto,
} from "./users.types.js";
import type { DbWallet } from "../wallets/wallets.types.js";

const isDuplicateEmailError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
};

const toUserDto = (user: DbUser): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatar_url,
  createdAt: user.created_at,
});

const toBootstrapResponse = (user: DbUser, wallet: DbWallet): BootstrapUserResponse => ({
  user: toUserDto(user),
  wallet: {
    publicKey: wallet.public_key,
  },
});

export const bootstrapUser = async (
  input: BootstrapUserBody,
): Promise<BootstrapUserResponse> => {
  const existingUser = await findUserByEmail(input.email);

  if (existingUser) {
    const existingWallet = await findWalletByUserId(existingUser.id);
    const wallet = existingWallet ?? (await createWalletForUser(existingUser.id));
    await chainService.ensureUserTokenAccount(wallet.public_key);
    return toBootstrapResponse(existingUser, wallet);
  }

  try {
    const user = await createUser(input);
    const wallet = await createWalletForUser(user.id);
    await chainService.ensureUserTokenAccount(wallet.public_key);

    return toBootstrapResponse(user, wallet);
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      const user = await findUserByEmail(input.email);
      if (user) {
        const wallet = (await findWalletByUserId(user.id)) ?? (await createWalletForUser(user.id));
        await chainService.ensureUserTokenAccount(wallet.public_key);
        return toBootstrapResponse(user, wallet);
      }
    }

    throw internal("Could not bootstrap user", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};

export const getUserWallet = async (userId: string): Promise<GetUserWalletResponse> => {
  const users = await findUsersByIds([userId]);
  if (users.length === 0) {
    throw notFound("User not found", { userId });
  }

  const wallet = await findWalletByUserId(userId);
  if (!wallet) {
    throw notFound("Wallet not found", { userId });
  }

  const balance = await chainService.getUserTokenBalance(wallet.public_key);

  return {
    wallet: {
      publicKey: wallet.public_key,
      demoTokenBalance: balance.amount,
      tokenSymbol: balance.tokenSymbol,
      tokenMintAddress: balance.tokenMintAddress,
      environment: balance.environment,
      escrowMode: balance.escrowMode,
    },
  };
};
