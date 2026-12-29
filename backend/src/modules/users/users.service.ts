import { supabase } from "../../lib/supabase.js";
import { findUsersByIds } from "./users.repo.js";
import type { DbUser, UserDto } from "./users.types.js";

export type ListUsersResponse = {
  users: UserDto[];
};

export const toUserDto = (user: DbUser): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatar_url,
  createdAt: user.created_at,
});

export const listUserProfiles = async (id: string): Promise<ListUsersResponse> => {
  const {data, error} = await supabase.from("circle_members").select("circle_id").eq("user_id",id);
  if (error) throw error;
  const peers = await supabase.from("circle_members").select("user_id").in("circle_id",data.map(row=>row.circle_id));
  if (peers.error) throw peers.error;
  const users = await findUsersByIds([...new Set([id,...peers.data.map(row=>row.user_id)])]);
  return {users: users.map(user=>({...toUserDto(user), email: user.id===id ? user.email : ""}))};
};
