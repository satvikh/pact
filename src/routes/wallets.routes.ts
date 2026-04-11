import type { FastifyInstance } from "fastify";

import { badRequest, type ErrorResponse, toErrorResponse } from "../lib/errors.js";
import { getWalletBalance } from "../services/solana.service.js";
import {
  walletBalanceParamsSchema,
  type WalletBalanceParams,
  type WalletBalanceResponse,
} from "../types/wallet.js";

export const registerWalletRoutes = async (app: FastifyInstance) => {
  app.get<{
    Params: WalletBalanceParams;
    Reply: WalletBalanceResponse | ErrorResponse;
  }>("/wallets/:publicKey/balance", async (request, reply) => {
    const parsedParams = walletBalanceParamsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      const { statusCode, body } = toErrorResponse(
        badRequest("Request validation failed", parsedParams.error.flatten()),
      );
      return reply.status(statusCode).send(body);
    }

    const wallet = await getWalletBalance(parsedParams.data.publicKey);

    return reply.send({ wallet });
  });
};
