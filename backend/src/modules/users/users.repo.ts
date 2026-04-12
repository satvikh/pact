import { supabase } from "../../lib/supabase.js";
import type { DbUser } from "./users.types.js";

type CreateUserInput = {
  auth0Sub: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

const userColumns = "id,auth0_sub,name,email,avatar_url,created_at";
const legacyUserColumns = "id,name,email,avatar_url,created_at";
let auth0SubColumnMissing = false;

const isMissingAuth0SubColumn = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "42703" &&
  "message" in error &&
  typeof (error as { message?: unknown }).message === "string" &&
  (error as { message: string }).message.includes("auth0_sub");

const normalizeUser = (data: unknown): DbUser => {
  const user = data as Omit<DbUser, "auth0_sub"> & { auth0_sub?: string | null };
  return {
    ...user,
    auth0_sub: user.auth0_sub ?? null,
  };
};

const normalizeUsers = (data: unknown[] | null): DbUser[] =>
  (data ?? []).map(normalizeUser);

const markAuth0SubColumnMissing = () => {
  auth0SubColumnMissing = true;
};

const findLegacyUserById = async (userId: string): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .select(legacyUserColumns)
    .eq("id", userId)
    .single();

  if (error) {
    throw error;
  }

  return normalizeUser(data);
};

export const findUserByAuth0Sub = async (auth0Sub: string): Promise<DbUser | null> => {
  if (auth0SubColumnMissing) {
    return null;
  }

  const { data, error } = await supabase
    .from("users")
    .select(userColumns)
    .eq("auth0_sub", auth0Sub)
    .maybeSingle();

  if (error) {
    if (isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return null;
    }

    throw error;
  }

  return data ? normalizeUser(data) : null;
};

export const findUserByEmail = async (email: string): Promise<DbUser | null> => {
  const { data, error } = await supabase
    .from("users")
    .select(auth0SubColumnMissing ? legacyUserColumns : userColumns)
    .eq("email", email)
    .maybeSingle();

  if (error) {
    if (!auth0SubColumnMissing && isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return findUserByEmail(email);
    }

    throw error;
  }

  return data ? normalizeUser(data) : null;
};

export const findUsersByIds = async (userIds: string[]): Promise<DbUser[]> => {
  if (userIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("users")
    .select(auth0SubColumnMissing ? legacyUserColumns : userColumns)
    .in("id", userIds);

  if (error) {
    if (!auth0SubColumnMissing && isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return findUsersByIds(userIds);
    }

    throw error;
  }

  return normalizeUsers(data);
};

export const listUsers = async (): Promise<DbUser[]> => {
  const { data, error } = await supabase
    .from("users")
    .select(auth0SubColumnMissing ? legacyUserColumns : userColumns)
    .order("created_at", { ascending: true });

  if (error) {
    if (!auth0SubColumnMissing && isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return listUsers();
    }

    throw error;
  }

  return normalizeUsers(data);
};

export const createUser = async (input: CreateUserInput): Promise<DbUser> => {
  const { data, error } = await supabase
    .from("users")
    .insert(
      auth0SubColumnMissing
        ? {
            name: input.name,
            email: input.email,
            avatar_url: input.avatarUrl ?? null,
          }
        : {
            auth0_sub: input.auth0Sub,
            name: input.name,
            email: input.email,
            avatar_url: input.avatarUrl ?? null,
          },
    )
    .select(auth0SubColumnMissing ? legacyUserColumns : userColumns)
    .single();

  if (error) {
    if (!auth0SubColumnMissing && isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return createUser(input);
    }

    throw error;
  }

  return normalizeUser(data);
};

export const attachAuth0SubToUser = async (
  userId: string,
  auth0Sub: string,
): Promise<DbUser> => {
  if (auth0SubColumnMissing) {
    return findLegacyUserById(userId);
  }

  const { data, error } = await supabase
    .from("users")
    .update({
      auth0_sub: auth0Sub,
    })
    .eq("id", userId)
    .select(userColumns)
    .single();

  if (error) {
    if (isMissingAuth0SubColumn(error)) {
      markAuth0SubColumnMissing();
      return findLegacyUserById(userId);
    }

    throw error;
  }

  return normalizeUser(data);
};
