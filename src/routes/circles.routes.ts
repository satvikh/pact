import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../lib/errors.js";
import {
  createCircleWithMembers,
  getCircleById,
  listCirclesForUser,
} from "../services/circle.service.js";
import {
  createCircleBodySchema,
  getCircleParamsSchema,
  listCirclesQuerySchema,
  type CreateCircleBody,
  type CreateCircleResponse,
  type GetCircleParams,
  type GetCircleResponse,
  type ListCirclesQuery,
  type ListCirclesResponse,
} from "../types/circle.js";

export const registerCircleRoutes = async (app: FastifyInstance) => {
  app.post<{
    Body: CreateCircleBody;
    Reply: CreateCircleResponse | ErrorResponse;
  }>("/circles", async (request, reply) => {
    const parsedBody = createCircleBodySchema.safeParse(request.body);

    if (!parsedBody.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedBody.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const response = await createCircleWithMembers(parsedBody.data);

    return reply.status(201).send(response);
  });

  app.get<{
    Querystring: ListCirclesQuery;
    Reply: ListCirclesResponse | ErrorResponse;
  }>("/circles", async (request, reply) => {
    const parsedQuery = listCirclesQuerySchema.safeParse(request.query);

    if (!parsedQuery.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedQuery.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const response = await listCirclesForUser(parsedQuery.data.userId);

    return reply.send(response);
  });

  app.get<{
    Params: GetCircleParams;
    Reply: GetCircleResponse | ErrorResponse;
  }>("/circles/:circleId", async (request, reply) => {
    const parsedParams = getCircleParamsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedParams.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const response = await getCircleById(parsedParams.data.circleId);

    return reply.send(response);
  });
};
