import { conflict } from "../../lib/errors.js";
import { chainService } from "../chain/chain.service.js";
import {
  attachSupabaseAuthUserIdToUser,
  createUser,
  findUserByEmail,
  findUserBySupabaseAuthUserId,
} from "../users/users.repo.js";
import type { UserDto, WalletDto } from "../users/users.types.js";
import { toUserDto } from "../users/users.service.js";
import { findWalletByUserId } from "../wallets/wallets.repo.js";
import { createWalletForUser } from "../wallets/wallets.service.js";
import type { DbWallet } from "../wallets/wallets.types.js";
import type { AuthenticatedAppUser, AuthMeResponse, SupabaseAuthUserProfile } from "./auth.types.js";

type ResolverDependencies = {
  createUser: typeof createUser;
  findUserBySupabaseAuthUserId: typeof findUserBySupabaseAuthUserId;
  findUserByEmail: typeof findUserByEmail;
  attachSupabaseAuthUserIdToUser: typeof attachSupabaseAuthUserIdToUser;
  findWalletByUserId: typeof findWalletByUserId;
  createWalletForUser: typeof createWalletForUser;
  getUserSolBalance: typeof chainService.getUserSolBalance;
};

const toWalletDto = async (
  wallet: DbWallet,
  deps: ResolverDependencies,
): Promise<Required<WalletDto>> => {
  const solBalance = await deps.getUserSolBalance.call(chainService, wallet.public_key);

  return {
    publicKey: wallet.public_key,
    solBalance: solBalance.amount,
    solUsdPrice: solBalance.usdPrice,
    solUsdValue: solBalance.usdValue,
    environment: solBalance.environment,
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
  return async (profile: SupabaseAuthUserProfile): Promise<AuthenticatedAppUser> => {
    let user = await deps.findUserBySupabaseAuthUserId(profile.id);

    if (!user) {
      const emailMatch = await deps.findUserByEmail(profile.email);

      if (emailMatch) {
        if (
          emailMatch.supabase_auth_user_id &&
          emailMatch.supabase_auth_user_id !== profile.id
        ) {
          throw conflict("Email is already linked to a different Supabase account", {
            email: profile.email,
          });
        }

        user = emailMatch.supabase_auth_user_id === profile.id ? emailMatch : await deps.attachSupabaseAuthUserIdToUser(emailMatch.id, profile.id);
      } else {
        user = await deps.createUser({
          supabaseAuthUserId: profile.id,
          name: profile.name,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
        });
      }
    }

    const wallet = await ensureWallet(user.id, deps);
    const walletDto = await toWalletDto(wallet, deps);
    const userDto = toUserDto(user);

    return {
      ...userDto,
      supabaseAuthUserId: profile.id,
      wallet: walletDto,
    };
  };
};

export const resolveAuthenticatedUser = createAuthenticatedUserResolver({
  createUser,
  findUserBySupabaseAuthUserId,
  findUserByEmail,
  attachSupabaseAuthUserIdToUser,
  findWalletByUserId,
  createWalletForUser,
  getUserSolBalance: chainService.getUserSolBalance,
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
