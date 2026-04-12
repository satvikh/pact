import { listUsers } from "./users.repo.js";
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

export const listUserProfiles = async (): Promise<ListUsersResponse> => {
  const users = await listUsers();

  return {
    users: users.map(toUserDto),
  };
};
