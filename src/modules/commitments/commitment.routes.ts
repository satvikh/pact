import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import {
  castVote,
  createCommitment,
  getCommitment,
  listCommitments,
  resolveCommitment,
  submitProof,
} from "./commitment.service.js";
import {
  castVoteBodySchema,
  commitmentIdParamsSchema,
  createCommitmentBodySchema,
  listCommitmentsQuerySchema,
  submitProofBodySchema,
  type CastVoteBody,
  type CommitmentIdParams,
  type CreateCommitmentBody,
  type GetCommitmentResponse,
  type ListCommitmentsQuery,
  type ListCommitmentsResponse,
  type SubmitProofBody,
} from "./commitment.types.js";

const validationError = (error: unknown) =>
  toErrorResponse(badRequest("Request validation failed", error));

export const registerCommitmentRoutes = async (app: FastifyInstance) => {
  app.post<{
    Body: CreateCommitmentBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>("/commitments", async (request, reply) => {
    const parsedBody = createCommitmentBodySchema.safeParse(request.body);
    if (!parsedBody.success) {
      const { statusCode, body } = validationError(parsedBody.error.flatten());
      return reply.status(statusCode).send(body);
    }

    const response = await createCommitment(parsedBody.data);
    request.log.info({ commitmentId: response.commitment.id }, "commitment created");

    return reply.status(201).send(response);
  });

  app.get<{
    Querystring: ListCommitmentsQuery;
    Reply: ListCommitmentsResponse | ErrorResponse;
  }>("/commitments", async (request, reply) => {
    const parsedQuery = listCommitmentsQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      const { statusCode, body } = validationError(parsedQuery.error.flatten());
      return reply.status(statusCode).send(body);
    }

    return reply.send(await listCommitments(parsedQuery.data));
  });

  app.get<{
    Params: CommitmentIdParams;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>("/commitments/:id", async (request, reply) => {
    const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
    if (!parsedParams.success) {
      const { statusCode, body } = validationError(parsedParams.error.flatten());
      return reply.status(statusCode).send(body);
    }

    return reply.send(await getCommitment(parsedParams.data.id));
  });

  app.post<{
    Params: CommitmentIdParams;
    Body: SubmitProofBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>("/commitments/:id/submit-proof", async (request, reply) => {
    const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
    const parsedBody = submitProofBodySchema.safeParse(request.body);
    if (!parsedParams.success || !parsedBody.success) {
      const { statusCode, body } = validationError({
        params: parsedParams.success ? undefined : parsedParams.error.flatten(),
        body: parsedBody.success ? undefined : parsedBody.error.flatten(),
      });
      return reply.status(statusCode).send(body);
    }

    const response = await submitProof(parsedParams.data.id, parsedBody.data);
    request.log.info({ commitmentId: response.commitment.id }, "proof submitted");

    return reply.send(response);
  });

  app.post<{
    Params: CommitmentIdParams;
    Body: CastVoteBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>("/commitments/:id/votes", async (request, reply) => {
    const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
    const parsedBody = castVoteBodySchema.safeParse(request.body);
    if (!parsedParams.success || !parsedBody.success) {
      const { statusCode, body } = validationError({
        params: parsedParams.success ? undefined : parsedParams.error.flatten(),
        body: parsedBody.success ? undefined : parsedBody.error.flatten(),
      });
      return reply.status(statusCode).send(body);
    }

    const response = await castVote(parsedParams.data.id, parsedBody.data);
    request.log.info(
      {
        commitmentId: response.commitment.id,
        validatorId: parsedBody.data.validatorId,
        status: response.commitment.status,
      },
      "vote recorded",
    );

    return reply.send(response);
  });

  app.post<{
    Params: CommitmentIdParams;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>("/commitments/:id/resolve", async (request, reply) => {
    const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
    if (!parsedParams.success) {
      const { statusCode, body } = validationError(parsedParams.error.flatten());
      return reply.status(statusCode).send(body);
    }

    const response = await resolveCommitment(parsedParams.data.id);
    request.log.info(
      { commitmentId: response.commitment.id, status: response.commitment.status },
      "resolution computed",
    );

    return reply.send(response);
  });
};
