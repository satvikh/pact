import type { FastifyInstance } from "fastify";

import { type ErrorResponse } from "../../lib/errors.js";
import { listUserProfiles, type ListUsersResponse } from "./users.service.js";

export const registerUserRoutes = async (app: FastifyInstance) => {
  app.get<{
    Reply: ListUsersResponse | ErrorResponse;
  }>(
    "/users",
    { preHandler: app.authenticate },
    async (request, reply) => {
      return reply.send(await listUserProfiles(request.currentUser!.id));
    },
  );
};
