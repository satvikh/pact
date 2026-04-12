import type { JWTPayload } from "jose";

export type Auth0AccessTokenClaims = JWTPayload & {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
};

export type Auth0UserProfile = {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
};

export type AuthenticatedAppUser = {
  id: string;
  auth0Sub: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  wallet: {
    publicKey: string;
    demoTokenBalance: number;
    tokenSymbol: string;
    tokenMintAddress: string;
    environment: string;
    escrowMode: string;
  };
};

export type AuthMeResponse = {
  user: Omit<AuthenticatedAppUser, "auth0Sub" | "wallet">;
  wallet: AuthenticatedAppUser["wallet"];
};
