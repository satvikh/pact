import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

const parsedEnv = envSchema.parse(process.env);

const supabaseKey = parsedEnv.SUPABASE_SERVICE_ROLE_KEY ?? parsedEnv.SUPABASE_ANON_KEY;

if (!supabaseKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY");
}

export const env = {
  PORT: parsedEnv.PORT,
  SUPABASE_URL: parsedEnv.SUPABASE_URL,
  SUPABASE_KEY: supabaseKey,
};
