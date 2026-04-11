import { conflict, internal } from "../lib/errors.js";
import { createUser, findUserByEmail } from "../repositories/user.repo.js";
import { createWalletForUser } from "./wallet.service.js";
import type {
  BootstrapUserBody,
  BootstrapUserResponse,
  DbUser,
  DbWallet,
  UserDto,
} from "../types/user.js";

const isDuplicateEmailError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
};

const toUserDto = (user: DbUser): UserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatar_url,
  createdAt: user.created_at,
});

const toBootstrapResponse = (user: DbUser, wallet: DbWallet): BootstrapUserResponse => ({
  user: toUserDto(user),
  wallet: {
    publicKey: wallet.public_key,
  },
});

export const bootstrapUser = async (
  input: BootstrapUserBody,
): Promise<BootstrapUserResponse> => {
  const existingUser = await findUserByEmail(input.email);

  if (existingUser) {
    throw conflict("A user with this email already exists", { email: input.email });
  }

  try {
    const user = await createUser(input);
    const wallet = await createWalletForUser(user.id);

    return toBootstrapResponse(user, wallet);
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      throw conflict("A user with this email already exists", { email: input.email });
    }

    throw internal("Could not bootstrap user", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};
