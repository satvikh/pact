import { randomBytes } from "node:crypto";
Object.assign(process.env, {
  NODE_ENV: "test",
  SUPABASE_URL: "http://localhost:54321",
  SUPABASE_SECRET_KEY: "test-secret",
  ESCROW_MODE: "mocked",
  SOLANA_DEMO_TOKEN_MINT: "DEMO_USDC_MOCK_MINT",
  WALLET_KEY_HEX: randomBytes(32).toString("hex"),
});
