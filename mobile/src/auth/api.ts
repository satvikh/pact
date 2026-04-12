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
    solBalance: number | null;
    solUsdPrice: number;
    solUsdValue: number | null;
    environment: string;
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

  const rawBody = await response.text();
  const body = rawBody ? ((() => {
    try {
      return JSON.parse(rawBody) as unknown;
    } catch {
      return null;
    }
  })()) : null;

  if (!response.ok) {
    const errorMessage =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof (body as { error?: { message?: unknown } }).error?.message === "string"
        ? ((body as { error?: { message?: string } }).error?.message ?? "Could not load your Pact profile")
        : "Could not load your Pact profile";
    throw new Error(errorMessage);
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("user" in body) ||
    !("wallet" in body) ||
    !(body as { user?: unknown }).user
  ) {
    throw new Error(
      "Backend auth response was invalid. Check that EXPO_PUBLIC_API_BASE_URL points at the backend deployment.",
    );
  }

  return body as CurrentUserResponse;
};
