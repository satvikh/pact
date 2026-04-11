import { supabase } from "../../lib/supabase.js";
import type { DbUser } from "./users.types.js";

type CreateUserInput = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

export const findUserByEmail = async (email: string): Promise<DbUser | null> => {
  const { data, error } = await supabase
    .from("users")
    .select("id,name,email,avatar_url,created_at")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbUser | null;
};

export const findUsersByIds = async (userIds: string[]): Promise<DbUser[]> => {
  if (userIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("users")
    .select("id,name,email,avatar_url,created_at")
    .in("id", userIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbUser[];
};

export const createUser = async (input: CreateUserInput): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .insert({
      name: input.name,
      email: input.email,
      avatar_url: input.avatarUrl ?? null,
    })
    .select("id,name,email,avatar_url,created_at")
    .single();

  if (error) {
    throw error;
  }

  return data as DbUser;
};
