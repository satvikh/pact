import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import {
  changeCommitment,
  castVote,
  createCommitment,
  getCommitment,
  listCommitments,
  resolveCommitment,
  submitProof,
  uploadProofImage,
} from "./commitment.service.js";
import {
  castVoteBodySchema,
  commitmentIdParamsSchema,
  createCommitmentBodySchema,
  listCommitmentsQuerySchema,
  submitProofBodySchema,
  uploadProofImageBodySchema,
  type CastVoteBody,
  type CommitmentIdParams,
  type CreateCommitmentBody,
  type GetCommitmentResponse,
  type ListCommitmentsQuery,
  type ListCommitmentsResponse,
  type SubmitProofBody,
  type UploadProofImageBody,
  type UploadProofImageResponse,
} from "./commitment.types.js";
import { PROOF_IMAGE_UPLOAD_BODY_LIMIT_BYTES } from "./proof-storage.service.js";

const validationError = (error: unknown) =>
  toErrorResponse(badRequest("Request validation failed", error));

export const registerCommitmentRoutes = async (app: FastifyInstance) => {
  app.post("/commitments/:id/cancel", {preHandler:app.authenticate}, async req =>
    changeCommitment(commitmentIdParamsSchema.parse(req.params).id,req.currentUser!.id,"cancel"));
  app.post("/commitments/:id/edit", {preHandler:app.authenticate}, async req =>
    changeCommitment(commitmentIdParamsSchema.parse(req.params).id,req.currentUser!.id,"edit",
      createCommitmentBodySchema.pick({title:true,description:true,deadline:true}).parse(req.body)));
  app.post<{
    Body: CreateCommitmentBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>(
    "/commitments",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedBody = createCommitmentBodySchema.safeParse(request.body);
    if (!parsedBody.success) {
      const { statusCode, body } = validationError(parsedBody.error.flatten());
      return reply.status(statusCode).send(body);
    }

    const response = await createCommitment(parsedBody.data, request.currentUser!.id);
    request.log.info({ commitmentId: response.commitment.id }, "commitment created");

    return reply.status(201).send(response);
    },
  );

  app.get<{
    Querystring: ListCommitmentsQuery;
    Reply: ListCommitmentsResponse | ErrorResponse;
  }>(
    "/commitments",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedQuery = listCommitmentsQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      const { statusCode, body } = validationError(parsedQuery.error.flatten());
      return reply.status(statusCode).send(body);
    }

    return reply.send(await listCommitments(parsedQuery.data, request.currentUser!.id));
    },
  );

  app.get<{
    Params: CommitmentIdParams;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>(
    "/commitments/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
    if (!parsedParams.success) {
      const { statusCode, body } = validationError(parsedParams.error.flatten());
      return reply.status(statusCode).send(body);
    }

    return reply.send(await getCommitment(parsedParams.data.id, request.currentUser!.id));
    },
  );

  app.post<{
    Params: CommitmentIdParams;
    Body: UploadProofImageBody;
    Reply: UploadProofImageResponse | ErrorResponse;
  }>(
    "/commitments/:id/proof-image",
    { preHandler: app.authenticate, bodyLimit: PROOF_IMAGE_UPLOAD_BODY_LIMIT_BYTES },
    async (request, reply) => {
      const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
      const parsedBody = uploadProofImageBodySchema.safeParse(request.body);
      if (!parsedParams.success || !parsedBody.success) {
        const { statusCode, body } = validationError({
          params: parsedParams.success ? undefined : parsedParams.error.flatten(),
          body: parsedBody.success ? undefined : parsedBody.error.flatten(),
        });
        return reply.status(statusCode).send(body);
      }

      const response = await uploadProofImage(
        parsedParams.data.id,
        parsedBody.data,
        request.currentUser!.id,
      );

      return reply.status(201).send(response);
    },
  );

  app.post<{
    Params: CommitmentIdParams;
    Body: SubmitProofBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>(
    "/commitments/:id/submit-proof",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
      const parsedBody = submitProofBodySchema.safeParse(request.body);
      if (!parsedParams.success || !parsedBody.success) {
        const { statusCode, body } = validationError({
          params: parsedParams.success ? undefined : parsedParams.error.flatten(),
          body: parsedBody.success ? undefined : parsedBody.error.flatten(),
        });
        return reply.status(statusCode).send(body);
      }

      const response = await submitProof(
        parsedParams.data.id,
        parsedBody.data,
        request.currentUser!.id,
      );
      request.log.info({ commitmentId: response.commitment.id }, "proof submitted");

      return reply.send(response);
    },
  );

  app.post<{
    Params: CommitmentIdParams;
    Body: CastVoteBody;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>(
    "/commitments/:id/votes",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
      const parsedBody = castVoteBodySchema.safeParse(request.body);
      if (!parsedParams.success || !parsedBody.success) {
        const { statusCode, body } = validationError({
          params: parsedParams.success ? undefined : parsedParams.error.flatten(),
          body: parsedBody.success ? undefined : parsedBody.error.flatten(),
        });
        return reply.status(statusCode).send(body);
      }

      const response = await castVote(
        parsedParams.data.id,
        parsedBody.data,
        request.currentUser!.id,
      );
      request.log.info(
        {
          commitmentId: response.commitment.id,
          validatorId: request.currentUser!.id,
          status: response.commitment.status,
        },
        "vote recorded",
      );

      return reply.send(response);
    },
  );

  app.post<{
    Params: CommitmentIdParams;
    Reply: GetCommitmentResponse | ErrorResponse;
  }>(
    "/commitments/:id/resolve",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const parsedParams = commitmentIdParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        const { statusCode, body } = validationError(parsedParams.error.flatten());
        return reply.status(statusCode).send(body);
      }

      const response = await resolveCommitment(parsedParams.data.id, request.currentUser!.id);
      request.log.info(
        { commitmentId: response.commitment.id, status: response.commitment.status },
        "resolution computed",
      );

      return reply.send(response);
    },
  );
};
