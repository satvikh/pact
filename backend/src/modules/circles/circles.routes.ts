import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import {
  createCircleWithMembers,
  getCircleById,
  listCirclesForUser,
} from "./circles.service.js";
import {
  createCircleBodySchema,
  getCircleParamsSchema,
  type CreateCircleBody,
  type CreateCircleResponse,
  type GetCircleParams,
  type GetCircleResponse,
  type ListCirclesResponse,
} from "./circles.types.js";

export const registerCircleRoutes = async (app: FastifyInstance) => {
  app.post<{
    Body: CreateCircleBody;
    Reply: CreateCircleResponse | ErrorResponse;
  }>(
    "/circles",
    { preHandler: app.authenticate },
    async (request, reply) => {
    const parsedBody = createCircleBodySchema.safeParse(request.body);

    if (!parsedBody.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedBody.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const response = await createCircleWithMembers(parsedBody.data, request.currentUser!.id);

    return reply.status(201).send(response);
    },
  );

  app.get<{
    Reply: ListCirclesResponse | ErrorResponse;
  }>(
    "/circles",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const response = await listCirclesForUser(request.currentUser!.id);

      return reply.send(response);
    },
  );

  app.get<{
    Params: GetCircleParams;
    Reply: GetCircleResponse | ErrorResponse;
  }>(
    "/circles/:circleId",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = getCircleParamsSchema.safeParse(request.params);

      if (!parsedParams.success) {
        const { statusCode, body } = toErrorResponse(
          badRequest("Request validation failed", parsedParams.error.flatten()),
        );
        return reply.status(statusCode).send(body);
      }

      const response = await getCircleById(parsedParams.data.circleId, request.currentUser!.id);

      return reply.send(response);
    },
  );
};
