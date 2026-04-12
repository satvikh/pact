import Constants from "expo-constants";

type AuthConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  apiBaseUrl: string;
};

const expoExtra = (Constants.expoConfig?.extra ?? Constants.manifest2?.extra ?? {}) as Partial<{
  supabaseUrl: string;
  supabaseAnonKey: string;
  apiBaseUrl: string;
}>;

export const authConfig: AuthConfig = {
  supabaseUrl:
    expoExtra.supabaseUrl?.trim().replace(/\/+$/, "") ??
    process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") ??
    "",
  supabaseAnonKey:
    expoExtra.supabaseAnonKey?.trim() ??
    (Constants.expoConfig?.extra as { supabaseKey?: string } | undefined)?.supabaseKey?.trim() ??
    process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim() ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ??
    "",
  apiBaseUrl:
    expoExtra.apiBaseUrl?.trim().replace(/\/+$/, "") ??
    process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "") ??
    "https://pact-black.vercel.app",
};

export const isAuthConfigured =
  Boolean(authConfig.supabaseUrl) &&
  Boolean(authConfig.supabaseAnonKey) &&
  Boolean(authConfig.apiBaseUrl);
