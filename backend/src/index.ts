import cors from "@fastify/cors";
import Fastify from "fastify";

import { env } from "./lib/env.js";
import { toErrorResponse } from "./lib/errors.js";
import { supabase } from "./lib/supabase.js";
import { registerAuthPlugin } from "./modules/auth/auth.plugin.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { chainService } from "./modules/chain/chain.service.js";
import { registerCommitmentRoutes } from "./modules/commitments/commitment.routes.js";
import { registerCircleRoutes } from "./modules/circles/circles.routes.js";
import { registerDevRoutes } from "./modules/dev/dev.routes.js";
import { registerInviteRoutes } from "./modules/invites/invites.routes.js";
import { registerUserRoutes } from "./modules/users/users.routes.js";
import { registerWalletRoutes } from "./modules/wallets/wallets.routes.js";

export const buildServer = async () => {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: true,
  });

  await registerAuthPlugin(app);
  await registerAuthRoutes(app);
  await registerUserRoutes(app);
  await registerWalletRoutes(app);
  await registerCircleRoutes(app);
  await registerInviteRoutes(app);
  await registerCommitmentRoutes(app);
  await registerDevRoutes(app);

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

const app = await buildServer();

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
