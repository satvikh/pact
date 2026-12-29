import { supabase } from "../../lib/supabase.js";
import type { DbUser } from "./users.types.js";

type CreateUserInput = {
  supabaseAuthUserId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

const userColumns = "id,supabase_auth_user_id,name,email,avatar_url,created_at";

export const findUserBySupabaseAuthUserId = async (
  supabaseAuthUserId: string,
): Promise<DbUser | null> => {
  const { data, error } = await supabase
    .from("users")
    .select(userColumns)
    .eq("supabase_auth_user_id", supabaseAuthUserId)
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
      supabase_auth_user_id: input.supabaseAuthUserId,
      name: input.name,
      email: input.email,
      avatar_url: input.avatarUrl ?? null,
    })
    .select(userColumns)
    .single();

  if (error?.code==="23505") {
    const existing = await findUserBySupabaseAuthUserId(input.supabaseAuthUserId);
    if(existing) return existing;
  }
  if (error) {
    throw error;
  }

  return data as DbUser;
};

export const attachSupabaseAuthUserIdToUser = async (
  userId: string,
  supabaseAuthUserId: string,
): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .update({
      supabase_auth_user_id: supabaseAuthUserId,
    })
    .is("supabase_auth_user_id",null)
    .eq("id", userId)
    .select(userColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbUser;
};
