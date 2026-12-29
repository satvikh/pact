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
import { registerInviteRoutes } from "./modules/invites/invites.routes.js";
import { registerUserRoutes } from "./modules/users/users.routes.js";
import { registerWalletRoutes } from "./modules/wallets/wallets.routes.js";

export const buildServer = async () => {
  await chainService.verifyCluster();
  const app = Fastify({
    logger: true,
    disableRequestLogging: true,
  });

  await app.register(cors, {
    origin: new URL(env.FRONTEND_BASE_URL).origin,
  });

  await registerAuthPlugin(app);
  await registerAuthRoutes(app);
  await registerUserRoutes(app);
  await registerWalletRoutes(app);
  await registerCircleRoutes(app);
  await registerInviteRoutes(app);
  await registerCommitmentRoutes(app);

  app.get("/", async () => {
    return {
      ok: true,
      service: "pact-backend",
      health: "/health",
    };
  });

  app.get("/health", async (_request, reply) => {
    const { error } = await supabase.from("users").select("id").limit(1);
    const chain = await chainService.getHealth();
    const { data: bucket } = await supabase.storage.getBucket(env.PROOF_STORAGE_BUCKET);
    const storageReady = bucket?.public === false;
    const ok = !error && chain.ok && storageReady;
    if (!ok) reply.code(503);

    return {
      ok,
      storage: { ok: storageReady },
      app: {
        ok: true,
        nodeEnv: env.NODE_ENV,
      },
      db: {
        ok: !error,
      },
      chain,
      config: {
        environment: env.SOLANA_ENVIRONMENT,
        escrowMode: env.ESCROW_MODE,
        tokenSymbol: env.TOKEN_SYMBOL,
        tokenMintAddress: env.SOLANA_DEMO_TOKEN_MINT,
        devRoutesEnabled: false,
      },
    };
  });

  app.setErrorHandler((error, request, reply) => {
    const { statusCode, body } = toErrorResponse(error);
    delete body.error.details;
    if (statusCode >= 500)
      request.log.error({ statusCode, route: request.routeOptions.url }, "Request failed");
    reply.status(statusCode).send(body);
  });

  return app;
};
