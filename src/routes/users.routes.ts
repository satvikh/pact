import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../lib/errors.js";
import { bootstrapUser } from "../services/user.service.js";
import {
  bootstrapUserBodySchema,
  type BootstrapUserResponse,
} from "../types/user.js";

export const registerUserRoutes = async (app: FastifyInstance) => {
  app.post<{ Reply: BootstrapUserResponse | ErrorResponse }>(
    "/users/bootstrap",
    async (request, reply) => {
      const parsedBody = bootstrapUserBodySchema.safeParse(request.body);

      if (!parsedBody.success) {
        const { statusCode, body } = toErrorResponse(
          badRequest("Request validation failed", parsedBody.error.flatten()),
        );
        return reply.status(statusCode).send(body);
      }

      const response = await bootstrapUser(parsedBody.data);

      return reply.status(201).send(response);
    },
  );
};
