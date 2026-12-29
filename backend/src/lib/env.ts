import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  WALLET_KEY_HEX: z.string().regex(/^[a-f0-9]{64}$/i),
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
  PACT_REVIEWER_DEMO: z.enum(["yes","no"]).default("no"),
  SOLANA_SERVER_KEYPAIR_PATH: z.string().trim().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
  FRONTEND_BASE_URL: z
    .string()
    .trim()
    .url()
    .default("http://localhost:8081"),
  ESCROW_MODE: z.enum(["mocked", "spl_token"]).default("mocked"),
}).superRefine((value, context) => {
  if (value.ESCROW_MODE === "spl_token" && value.SOLANA_DEMO_TOKEN_MINT === "DEMO_USDC_MOCK_MINT") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["SOLANA_DEMO_TOKEN_MINT"],
      message: "SOLANA_DEMO_TOKEN_MINT must be configured for spl_token escrow mode",
    });
  }
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  WALLET_KEY_HEX: parsedEnv.WALLET_KEY_HEX,
  PORT: parsedEnv.PORT,
  NODE_ENV: parsedEnv.NODE_ENV,
  SOLANA_RPC_URL: parsedEnv.SOLANA_RPC_URL,
  SOLANA_ENVIRONMENT: parsedEnv.SOLANA_ENVIRONMENT,
  SOLANA_DEMO_TOKEN_MINT: parsedEnv.SOLANA_DEMO_TOKEN_MINT,
  PACT_REVIEWER_DEMO: parsedEnv.PACT_REVIEWER_DEMO==="yes",
  SOLANA_SERVER_KEYPAIR_PATH: parsedEnv.SOLANA_SERVER_KEYPAIR_PATH,
  SUPABASE_URL: parsedEnv.SUPABASE_URL,
  SUPABASE_SECRET_KEY: parsedEnv.SUPABASE_SECRET_KEY,
  PROOF_STORAGE_BUCKET: "proof-evidence",
  FRONTEND_BASE_URL: parsedEnv.FRONTEND_BASE_URL,
  ESCROW_MODE: parsedEnv.ESCROW_MODE,
  TOKEN_SYMBOL: "DEMO_USDC" as const,
  MAX_DEMO_STAKE_AMOUNT: 1_000,
};
