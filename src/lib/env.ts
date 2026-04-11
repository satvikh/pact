import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  SOLANA_RPC_URL: z.string().url().default("https://api.devnet.solana.com"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  PORT: parsedEnv.PORT,
  SOLANA_RPC_URL: parsedEnv.SOLANA_RPC_URL,
  SUPABASE_URL: parsedEnv.SUPABASE_URL,
  SUPABASE_SECRET_KEY: parsedEnv.SUPABASE_SECRET_KEY,
};
