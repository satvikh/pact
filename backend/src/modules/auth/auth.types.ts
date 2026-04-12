export type SupabaseAuthUserProfile = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};

export type AuthenticatedAppUser = {
  id: string;
  supabaseAuthUserId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  wallet: {
    publicKey: string;
    solBalance: number | null;
    solUsdPrice: number;
    solUsdValue: number | null;
    environment: string;
  };
};

export type AuthMeResponse = {
  user: Omit<AuthenticatedAppUser, "supabaseAuthUserId" | "wallet">;
  wallet: AuthenticatedAppUser["wallet"];
};
