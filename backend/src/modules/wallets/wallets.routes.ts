import type { FastifyInstance } from "fastify";

import { type ErrorResponse } from "../../lib/errors.js";
import type { WalletBalanceResponse } from "./wallets.types.js";

export const registerWalletRoutes = async (app: FastifyInstance) => {
  app.get<{
    Reply: WalletBalanceResponse | ErrorResponse;
  }>(
    "/wallets/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
      return reply.send({ wallet: request.currentUser!.wallet });
    },
  );
};
