import type { FastifyInstance } from "fastify";

import { type ErrorResponse } from "../../lib/errors.js";
import { getWalletBalance } from "./wallets.service.js";
import type { WalletBalanceResponse } from "./wallets.types.js";

export const registerWalletRoutes = async (app: FastifyInstance) => {
  app.get<{
    Reply: WalletBalanceResponse | ErrorResponse;
  }>(
    "/wallets/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const wallet = await getWalletBalance(request.currentUser!.wallet.publicKey);
      return reply.send({ wallet });
    },
  );
};
