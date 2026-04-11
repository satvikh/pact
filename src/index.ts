import cors from "@fastify/cors";
import Fastify from "fastify";

import { env } from "./lib/env.js";
import { toErrorResponse } from "./lib/errors.js";
import { registerCircleRoutes } from "./routes/circles.routes.js";
import { registerUserRoutes } from "./routes/users.routes.js";
import { registerWalletRoutes } from "./routes/wallets.routes.js";

export const buildServer = async () => {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: true,
  });

  await registerUserRoutes(app);
  await registerWalletRoutes(app);
  await registerCircleRoutes(app);

  app.get("/health", async () => ({
    ok: true,
  }));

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
