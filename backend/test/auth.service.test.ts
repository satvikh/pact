import assert from "node:assert/strict";
import test from "node:test";

import { createAuthenticatedUserResolver } from "../src/modules/auth/auth.service.js";
import type { SupabaseAuthUserProfile } from "../src/modules/auth/auth.types.js";
import type { DbUser } from "../src/modules/users/users.types.js";
import type { DbWallet } from "../src/modules/wallets/wallets.types.js";

const userProfile = (
  overrides: Partial<SupabaseAuthUserProfile> = {},
): SupabaseAuthUserProfile => ({
  id: "11111111-1111-4111-8111-111111111111",
  email: "person@example.com",
  name: "Pact Person",
  avatarUrl: "https://example.com/avatar.png",
  ...overrides,
});

const makeDependencies = () => {
  const users: DbUser[] = [];
  const wallets: DbWallet[] = [];
  let userCounter = 1;
  let walletCounter = 1;

  const findUserBySupabaseAuthUserId = async (supabaseAuthUserId: string) =>
    users.find((user) => user.supabase_auth_user_id === supabaseAuthUserId) ?? null;
  const findUserByEmail = async (email: string) =>
    users.find((user) => user.email === email) ?? null;
  const createUser = async (input: {
    supabaseAuthUserId: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  }) => {
    const user: DbUser = {
      id: `user-${userCounter++}`,
      supabase_auth_user_id: input.supabaseAuthUserId,
      name: input.name,
      email: input.email,
      avatar_url: input.avatarUrl ?? null,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    return user;
  };
  const attachSupabaseAuthUserIdToUser = async (
    userId: string,
    supabaseAuthUserId: string,
  ) => {
    const user = users.find((entry) => entry.id === userId)!;
    user.supabase_auth_user_id = supabaseAuthUserId;
    return user;
  };
  const findWalletByUserId = async (userId: string) =>
    wallets.find((wallet) => wallet.user_id === userId) ?? null;
  const createWalletForUser = async (userId: string) => {
    const wallet: DbWallet = {
      id: `wallet-${walletCounter++}`,
      user_id: userId,
      public_key: `wallet-${userId}`,
      encrypted_private_key: "encrypted",
      created_at: new Date().toISOString(),
    };
    wallets.push(wallet);
    return wallet;
  };
  const getUserSolBalance = async (walletAddress: string) => ({
    walletAddress,
    amount: 0.25,
    usdPrice: 150,
    usdValue: 37.5,
    environment: "devnet" as const,
  });

  return {
    deps: {
      createUser,
      findUserBySupabaseAuthUserId,
      findUserByEmail,
      attachSupabaseAuthUserIdToUser,
      findWalletByUserId,
      createWalletForUser,
      getUserSolBalance,
    },
    users,
    wallets,
  };
};

test("first authenticated use creates an app user and wallet", async () => {
  const { deps, users, wallets } = makeDependencies();
  const resolveAuthenticatedUser = createAuthenticatedUserResolver(deps);

  const currentUser = await resolveAuthenticatedUser(userProfile());

  assert.equal(users.length, 1);
  assert.equal(wallets.length, 1);
  assert.equal(currentUser.supabaseAuthUserId, "11111111-1111-4111-8111-111111111111");
  assert.equal(currentUser.wallet.publicKey, "wallet-user-1");
});

test("repeat authenticated use reuses the same app user", async () => {
  const { deps, users, wallets } = makeDependencies();
  const resolveAuthenticatedUser = createAuthenticatedUserResolver(deps);

  await resolveAuthenticatedUser(userProfile());
  const again = await resolveAuthenticatedUser(userProfile());

  assert.equal(users.length, 1);
  assert.equal(wallets.length, 1);
  assert.equal(again.id, "user-1");
});

test("matching email links supabase_auth_user_id exactly once", async () => {
  const { deps, users, wallets } = makeDependencies();
  users.push({
    id: "existing-user",
    supabase_auth_user_id: null,
    name: "Existing",
    email: "person@example.com",
    avatar_url: null,
    created_at: new Date().toISOString(),
  });
  wallets.push({
    id: "existing-wallet",
    user_id: "existing-user",
    public_key: "wallet-existing-user",
    encrypted_private_key: "encrypted",
    created_at: new Date().toISOString(),
  });

  const resolveAuthenticatedUser = createAuthenticatedUserResolver(deps);
  const currentUser = await resolveAuthenticatedUser(userProfile());

  assert.equal(users.length, 1);
  assert.equal(
    users[0]?.supabase_auth_user_id,
    "11111111-1111-4111-8111-111111111111",
  );
  assert.equal(currentUser.id, "existing-user");
  assert.equal(currentUser.wallet.publicKey, "wallet-existing-user");
});
