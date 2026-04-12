import assert from "node:assert/strict";
import test from "node:test";

import { createAuthenticatedUserResolver } from "../src/modules/auth/auth.service.js";
import type { Auth0UserProfile } from "../src/modules/auth/auth.types.js";
import type { DbUser } from "../src/modules/users/users.types.js";
import type { DbWallet } from "../src/modules/wallets/wallets.types.js";

const userProfile = (overrides: Partial<Auth0UserProfile> = {}): Auth0UserProfile => ({
  sub: "auth0|abc123",
  email: "person@example.com",
  name: "Pact Person",
  picture: "https://example.com/avatar.png",
  ...overrides,
});

const makeDependencies = () => {
  const users: DbUser[] = [];
  const wallets: DbWallet[] = [];
  let userCounter = 1;
  let walletCounter = 1;

  const findUserByAuth0Sub = async (auth0Sub: string) =>
    users.find((user) => user.auth0_sub === auth0Sub) ?? null;
  const findUserByEmail = async (email: string) =>
    users.find((user) => user.email === email) ?? null;
  const createUser = async (input: {
    auth0Sub: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  }) => {
    const user: DbUser = {
      id: `user-${userCounter++}`,
      auth0_sub: input.auth0Sub,
      name: input.name,
      email: input.email,
      avatar_url: input.avatarUrl ?? null,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    return user;
  };
  const attachAuth0SubToUser = async (userId: string, auth0Sub: string) => {
    const user = users.find((entry) => entry.id === userId)!;
    user.auth0_sub = auth0Sub;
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
  const getUserTokenBalance = async (walletAddress: string) => ({
    walletAddress,
    amount: 42,
    tokenSymbol: "DEMO_USDC" as const,
    tokenMintAddress: "DEMO_USDC_MOCK_MINT",
    environment: "devnet" as const,
    escrowMode: "mocked" as const,
  });

  return {
    deps: {
      createUser,
      findUserByAuth0Sub,
      findUserByEmail,
      attachAuth0SubToUser,
      findWalletByUserId,
      createWalletForUser,
      getUserTokenBalance,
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
  assert.equal(currentUser.auth0Sub, "auth0|abc123");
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

test("matching email backfills auth0_sub exactly once", async () => {
  const { deps, users, wallets } = makeDependencies();
  users.push({
    id: "existing-user",
    auth0_sub: null,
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
  assert.equal(users[0]?.auth0_sub, "auth0|abc123");
  assert.equal(currentUser.id, "existing-user");
  assert.equal(currentUser.wallet.publicKey, "wallet-existing-user");
});
