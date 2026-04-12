import { authConfig } from "./config";

export type CurrentUserResponse = {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    createdAt: string;
  };
  wallet: {
    publicKey: string;
    demoTokenBalance: number;
    tokenSymbol: string;
    tokenMintAddress: string;
    environment: string;
    escrowMode: string;
  };
};

export const fetchCurrentUser = async (
  accessToken: string,
): Promise<CurrentUserResponse> => {
  const response = await fetch(`${authConfig.apiBaseUrl}/auth/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error?.message ?? "Could not load your Pact profile");
  }

  return body as CurrentUserResponse;
};
