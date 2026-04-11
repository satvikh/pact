import { supabase } from "../lib/supabase.js";
import type { DbUser } from "../types/user.js";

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
