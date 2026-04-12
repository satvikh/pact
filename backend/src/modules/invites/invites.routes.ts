import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import { acceptInvite, createInviteForCircle, getInvitePreview } from "./invites.service.js";
import {
  acceptCircleInviteBodySchema,
  createCircleInviteBodySchema,
  createCircleInviteParamsSchema,
  inviteCodeParamsSchema,
  type AcceptCircleInviteBody,
  type AcceptCircleInviteResponse,
  type CreateCircleInviteBody,
  type CreateCircleInviteParams,
  type CreateCircleInviteResponse,
  type GetCircleInviteResponse,
  type InviteCodeParams,
} from "./invites.types.js";

const validationError = (error: unknown) =>
  toErrorResponse(badRequest("Request validation failed", error));

export const registerInviteRoutes = async (app: FastifyInstance) => {
  app.post<{
    Params: CreateCircleInviteParams;
    Body: CreateCircleInviteBody;
    Reply: CreateCircleInviteResponse | ErrorResponse;
  }>(
    "/circles/:circleId/invites",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = createCircleInviteParamsSchema.safeParse(request.params);
      const parsedBody = createCircleInviteBodySchema.safeParse(request.body);

      if (!parsedParams.success || !parsedBody.success) {
        const { statusCode, body } = validationError({
          params: parsedParams.success ? undefined : parsedParams.error.flatten(),
          body: parsedBody.success ? undefined : parsedBody.error.flatten(),
        });
        return reply.status(statusCode).send(body);
      }

      const response = await createInviteForCircle(
        parsedParams.data.circleId,
        parsedBody.data,
        request.currentUser!.id,
      );

      return reply.status(201).send(response);
    },
  );

  app.get<{
    Params: InviteCodeParams;
    Reply: GetCircleInviteResponse | ErrorResponse;
  }>("/invites/:code", async (request, reply) => {
    const parsedParams = inviteCodeParamsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      const { statusCode, body } = validationError(parsedParams.error.flatten());
      return reply.status(statusCode).send(body);
    }

    return reply.send(await getInvitePreview(parsedParams.data.code));
  });

  app.post<{
    Params: InviteCodeParams;
    Body: AcceptCircleInviteBody;
    Reply: AcceptCircleInviteResponse | ErrorResponse;
  }>(
    "/invites/:code/accept",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = inviteCodeParamsSchema.safeParse(request.params);
      const parsedBody = acceptCircleInviteBodySchema.safeParse(request.body);

      if (!parsedParams.success || !parsedBody.success) {
        const { statusCode, body } = validationError({
          params: parsedParams.success ? undefined : parsedParams.error.flatten(),
          body: parsedBody.success ? undefined : parsedBody.error.flatten(),
        });
        return reply.status(statusCode).send(body);
      }

      return reply.send(await acceptInvite(parsedParams.data.code, request.currentUser!.id));
    },
  );
};
