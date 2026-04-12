import { supabase } from "../../lib/supabase.js";
import type { DbUser } from "./users.types.js";

type CreateUserInput = {
  auth0Sub: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

const userColumns = "id,auth0_sub,name,email,avatar_url,created_at";

export const findUserByAuth0Sub = async (auth0Sub: string): Promise<DbUser | null> => {
  const { data, error } = await supabase
    .from("users")
    .select(userColumns)
    .eq("auth0_sub", auth0Sub)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbUser | null;
};

export const findUserByEmail = async (email: string): Promise<DbUser | null> => {
  const { data, error } = await supabase
    .from("users")
    .select(userColumns)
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
    .select(userColumns)
    .in("id", userIds);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbUser[];
};

export const listUsers = async (): Promise<DbUser[]> => {
  const { data, error } = await supabase
    .from("users")
    .select(userColumns)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DbUser[];
};

export const createUser = async (input: CreateUserInput): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .insert({
      auth0_sub: input.auth0Sub,
      name: input.name,
      email: input.email,
      avatar_url: input.avatarUrl ?? null,
    })
    .select(userColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbUser;
};

export const attachAuth0SubToUser = async (
  userId: string,
  auth0Sub: string,
): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .update({
      auth0_sub: auth0Sub,
    })
    .eq("id", userId)
    .select(userColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbUser;
};
