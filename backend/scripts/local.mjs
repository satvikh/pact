// Bootstrap only new ignored local files. Never overwrite an existing wallet key.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = JSON.parse(
  execFileSync("supabase", ["status", "-o", "json"], { cwd: "..", encoding: "utf8" }),
);
if (!ANON_KEY || !SERVICE_ROLE_KEY || new URL(API_URL).hostname !== "127.0.0.1")
  throw Error("Expected local Supabase");
if (existsSync(".env") || existsSync("../mobile/.env")) throw Error("Existing configuration found");
const options = { mode: 0o600, flag: "wx" };
writeFileSync(
  ".env",
  `SUPABASE_URL=${API_URL}
SUPABASE_SECRET_KEY=${SERVICE_ROLE_KEY}
SUPABASE_ANON_KEY=${ANON_KEY}
WALLET_KEY_HEX=${randomBytes(32).toString("hex")}
ESCROW_MODE=mocked
FRONTEND_BASE_URL=http://localhost:8081
`,
  options,
);
writeFileSync(
  "../mobile/.env",
  `EXPO_PUBLIC_SUPABASE_URL=${API_URL}
EXPO_PUBLIC_SUPABASE_ANON_KEY=${ANON_KEY}
EXPO_PUBLIC_API_BASE_URL=http://localhost:5001
`,
  options,
);
