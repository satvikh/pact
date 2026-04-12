import cors from "@fastify/cors";
import Fastify from "fastify";

import { env } from "./lib/env.js";
import { toErrorResponse } from "./lib/errors.js";
import { supabase } from "./lib/supabase.js";
import { registerAuthPlugin } from "./modules/auth/auth.plugin.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { chainService } from "./modules/chain/chain.service.js";
import { registerCircleRoutes } from "./modules/circles/circles.routes.js";
import { registerCommitmentRoutes } from "./modules/commitments/commitment.routes.js";
import { registerDevRoutes } from "./modules/dev/dev.routes.js";
import { registerInviteRoutes } from "./modules/invites/invites.routes.js";
import { registerUserRoutes } from "./modules/users/users.routes.js";
import { registerWalletRoutes } from "./modules/wallets/wallets.routes.js";

const defaultAllowedOrigins = [
  "https://pact-front.vercel.app",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  
];

const isAllowedOrigin = (origin?: string) => {
  if (!origin) {
    return true;
  }

  if (defaultAllowedOrigins.includes(origin)) {
    return true;
  }

  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return true;
  }

  return false;
};

export const buildServer = async () => {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed"), false);
    },
  });

  await registerAuthPlugin(app);
  await registerAuthRoutes(app);
  await registerUserRoutes(app);
  await registerWalletRoutes(app);
  await registerCircleRoutes(app);
  await registerInviteRoutes(app);
  await registerCommitmentRoutes(app);
  await registerDevRoutes(app);

  app.get("/", async () => {
    return {
      ok: true,
      service: "pact-backend",
      health: "/health",
    };
  });

  app.get("/health", async () => {
    const { error } = await supabase.from("users").select("id").limit(1);
    const chain = await chainService.getHealth();

    return {
      ok: !error && chain.ok,
      app: {
        ok: true,
        nodeEnv: env.NODE_ENV,
      },
      db: {
        ok: !error,
        details: error?.message,
      },
      chain,
      config: {
        environment: env.SOLANA_ENVIRONMENT,
        escrowMode: env.ESCROW_MODE,
        tokenSymbol: env.TOKEN_SYMBOL,
        tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
        devRoutesEnabled: env.ENABLE_DEV_ROUTES,
      },
    };
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    const { statusCode, body } = toErrorResponse(error);
    reply.status(statusCode).send(body);
  });

  return app;
};
