import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  PORT: parsedEnv.PORT,
  SUPABASE_URL: parsedEnv.SUPABASE_URL,
  SUPABASE_SECRET_KEY: parsedEnv.SUPABASE_SECRET_KEY,
};
