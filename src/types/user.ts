import { z } from "zod";

export const bootstrapUserBodySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email().max(255).transform((email) => email.toLowerCase()),
  avatarUrl: z.string().trim().url().nullable().optional(),
});

export const getUserWalletParamsSchema = z.object({
  userId: z.string().uuid(),
});

export type BootstrapUserBody = z.infer<typeof bootstrapUserBodySchema>;
export type GetUserWalletParams = z.infer<typeof getUserWalletParamsSchema>;

export type UserDto = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
};

export type WalletDto = {
  publicKey: string;
  demoTokenBalance?: number;
  tokenSymbol?: string;
  tokenMintAddress?: string;
  environment?: string;
  escrowMode?: string;
};

export type BootstrapUserResponse = {
  user: UserDto;
  wallet: WalletDto;
};

export type GetUserWalletResponse = {
  wallet: Required<WalletDto>;
};

export type DbUser = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
};

export type DbWallet = {
  id: string;
  user_id: string;
  public_key: string;
  encrypted_private_key: string;
  created_at: string;
};
