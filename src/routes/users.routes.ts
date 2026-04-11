import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../lib/errors.js";
import { bootstrapUser, getUserWallet } from "../services/user.service.js";
import {
  bootstrapUserBodySchema,
  getUserWalletParamsSchema,
  type BootstrapUserResponse,
  type GetUserWalletParams,
  type GetUserWalletResponse,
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

  app.get<{
    Params: GetUserWalletParams;
    Reply: GetUserWalletResponse | ErrorResponse;
  }>("/users/:userId/wallet", async (request, reply) => {
    const parsedParams = getUserWalletParamsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedParams.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const response = await getUserWallet(parsedParams.data.userId);

    return reply.send(response);
  });
};
