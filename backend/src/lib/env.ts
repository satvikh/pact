import "dotenv/config";

import { z } from "zod";

const defaultAuth0Issuer = "https://pact-example.us.auth0.com/";
const defaultAuth0Audience = "https://api.pact.local";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  SOLANA_RPC_URL: z.string().url().default("https://api.devnet.solana.com"),
  SOLANA_ENVIRONMENT: z.enum(["devnet", "localnet"]).default("devnet"),
  SOLANA_DEMO_TOKEN_MINT: z
    .string()
    .trim()
    .min(1)
    .default("DEMO_USDC_MOCK_MINT"),
  SOLANA_SERVER_KEYPAIR_PATH: z.string().trim().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
  AUTH0_ISSUER_BASE_URL: z.string().url().default(defaultAuth0Issuer),
  AUTH0_AUDIENCE: z.string().trim().min(1).default(defaultAuth0Audience),
  ESCROW_MODE: z.enum(["mocked", "spl_token"]).default("mocked"),
  ENABLE_DEV_ROUTES: z
    .preprocess((value) => value ?? "false", z.string())
    .transform((value) => value === "true" || value === "1"),
}).superRefine((value, context) => {
  if (value.ESCROW_MODE === "spl_token" && value.SOLANA_DEMO_TOKEN_MINT === "DEMO_USDC_MOCK_MINT") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["SOLANA_DEMO_TOKEN_MINT"],
      message: "SOLANA_DEMO_TOKEN_MINT must be configured for spl_token escrow mode",
    });
  }

  if (
    value.NODE_ENV === "production" &&
    (value.AUTH0_ISSUER_BASE_URL === defaultAuth0Issuer ||
      value.AUTH0_AUDIENCE === defaultAuth0Audience)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["AUTH0_ISSUER_BASE_URL"],
      message: "Auth0 issuer and audience must be configured for authenticated environments",
    });
  }
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  PORT: parsedEnv.PORT,
  NODE_ENV: parsedEnv.NODE_ENV,
  SOLANA_RPC_URL: parsedEnv.SOLANA_RPC_URL,
  SOLANA_ENVIRONMENT: parsedEnv.SOLANA_ENVIRONMENT,
  SOLANA_DEMO_TOKEN_MINT: parsedEnv.SOLANA_DEMO_TOKEN_MINT,
  SOLANA_SERVER_KEYPAIR_PATH: parsedEnv.SOLANA_SERVER_KEYPAIR_PATH,
  SUPABASE_URL: parsedEnv.SUPABASE_URL,
  SUPABASE_SECRET_KEY: parsedEnv.SUPABASE_SECRET_KEY,
  AUTH0_ISSUER_BASE_URL: parsedEnv.AUTH0_ISSUER_BASE_URL,
  AUTH0_AUDIENCE: parsedEnv.AUTH0_AUDIENCE,
  ESCROW_MODE: parsedEnv.ESCROW_MODE,
  ENABLE_DEV_ROUTES: parsedEnv.ENABLE_DEV_ROUTES,
  TOKEN_SYMBOL: "DEMO_USDC" as const,
  MAX_DEMO_STAKE_AMOUNT: 1_000,
};
