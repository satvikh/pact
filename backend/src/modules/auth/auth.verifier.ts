import type { User } from "@supabase/supabase-js";

import { unauthorized } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";
import type { SupabaseAuthUserProfile } from "./auth.types.js";

const getDisplayName = (user: User): string => {
  const metadata = user.user_metadata as Record<string, unknown> | undefined;
  const rawName =
    metadata?.name ??
    metadata?.full_name ??
    metadata?.preferred_username ??
    user.email?.split("@")[0];

  return typeof rawName === "string" && rawName.trim()
    ? rawName.trim()
    : "Pact User";
};

export const extractBearerToken = (authorizationHeader?: string): string => {
  if (!authorizationHeader) {
    throw unauthorized();
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw unauthorized();
  }

  return token;
};

export const verifySupabaseAccessToken = async (
  accessToken: string,
): Promise<SupabaseAuthUserProfile> => {
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data.user) {
    throw unauthorized("Supabase token is invalid", error?.message);
  }

  if (!data.user.email || !data.user.email_confirmed_at) {
    throw unauthorized("Supabase profile requires a confirmed email address");
  }

  const metadata = data.user.user_metadata as Record<string, unknown> | undefined;

  return {
    id: data.user.id,
    email: data.user.email,
    name: getDisplayName(data.user),
    avatarUrl:
      typeof metadata?.avatar_url === "string" ? metadata.avatar_url : null,
  };
};
