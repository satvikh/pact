import type { FastifyInstance } from "fastify";

import { type ErrorResponse } from "../../lib/errors.js";
import { toAuthMeResponse } from "./auth.service.js";
import type { AuthMeResponse } from "./auth.types.js";

export const registerAuthRoutes = async (app: FastifyInstance) => {
  app.get<{
    Reply: AuthMeResponse | ErrorResponse;
  }>(
    "/auth/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
    return reply.send(toAuthMeResponse(request.currentUser!));
    },
  );
};
