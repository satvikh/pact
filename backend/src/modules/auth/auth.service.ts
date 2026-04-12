import { conflict } from "../../lib/errors.js";
import { chainService } from "../chain/chain.service.js";
import { createUser, findUserByAuth0Sub, findUserByEmail, attachAuth0SubToUser } from "../users/users.repo.js";
import type { DbUser, UserDto, WalletDto } from "../users/users.types.js";
import { findWalletByUserId } from "../wallets/wallets.repo.js";
import { createWalletForUser } from "../wallets/wallets.service.js";
import type { DbWallet } from "../wallets/wallets.types.js";
import type { Auth0UserProfile, AuthenticatedAppUser, AuthMeResponse } from "./auth.types.js";

type ResolverDependencies = {
  createUser: typeof createUser;
  findUserByAuth0Sub: typeof findUserByAuth0Sub;
  findUserByEmail: typeof findUserByEmail;
  attachAuth0SubToUser: typeof attachAuth0SubToUser;
  findWalletByUserId: typeof findWalletByUserId;
  createWalletForUser: typeof createWalletForUser;
  getUserTokenBalance: typeof chainService.getUserTokenBalance;
};

const toUserDto = (user: DbUser): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatar_url,
  createdAt: user.created_at,
});

const toWalletDto = async (
  wallet: DbWallet,
  deps: ResolverDependencies,
): Promise<Required<WalletDto>> => {
  const balance = await deps.getUserTokenBalance.call(chainService, wallet.public_key);

  return {
    publicKey: wallet.public_key,
    demoTokenBalance: balance.amount,
    tokenSymbol: balance.tokenSymbol,
    tokenMintAddress: balance.tokenMintAddress,
    environment: balance.environment,
    escrowMode: balance.escrowMode,
  };
};

const ensureWallet = async (
  userId: string,
  deps: ResolverDependencies,
): Promise<DbWallet> => {
  const existingWallet = await deps.findWalletByUserId(userId);
  return existingWallet ?? deps.createWalletForUser(userId);
};

export const createAuthenticatedUserResolver = (deps: ResolverDependencies) => {
  return async (profile: Auth0UserProfile): Promise<AuthenticatedAppUser> => {
    let user = await deps.findUserByAuth0Sub(profile.sub);

    if (!user) {
      const emailMatch = await deps.findUserByEmail(profile.email);

      if (emailMatch) {
        if (emailMatch.auth0_sub && emailMatch.auth0_sub !== profile.sub) {
          throw conflict("Email is already linked to a different Auth0 identity", {
            email: profile.email,
          });
        }

        user = await deps.attachAuth0SubToUser(emailMatch.id, profile.sub);
      } else {
        user = await deps.createUser({
          auth0Sub: profile.sub,
          name: profile.name,
          email: profile.email,
          avatarUrl: profile.picture,
        });
      }
    }

    const wallet = await ensureWallet(user.id, deps);
    const walletDto = await toWalletDto(wallet, deps);
    const userDto = toUserDto(user);

    return {
      ...userDto,
      auth0Sub: profile.sub,
      wallet: walletDto,
    };
  };
};

export const resolveAuthenticatedUser = createAuthenticatedUserResolver({
  createUser,
  findUserByAuth0Sub,
  findUserByEmail,
  attachAuth0SubToUser,
  findWalletByUserId,
  createWalletForUser,
  getUserTokenBalance: chainService.getUserTokenBalance,
});

export const toAuthMeResponse = (currentUser: AuthenticatedAppUser): AuthMeResponse => ({
  user: {
    id: currentUser.id,
    name: currentUser.name,
    email: currentUser.email,
    avatarUrl: currentUser.avatarUrl,
    createdAt: currentUser.createdAt,
  },
  wallet: currentUser.wallet,
});
