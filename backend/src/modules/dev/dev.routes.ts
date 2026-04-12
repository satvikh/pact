import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { env } from "../../lib/env.js";
import { badRequest, forbidden, notFound, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";
import { chainService } from "../chain/chain.service.js";

const fundWalletBodySchema = z.object({
  walletAddress: z.string().trim().min(1).optional(),
  amount: z.number().positive().max(env.MAX_DEMO_STAKE_AMOUNT).default(100),
});

export const registerDevRoutes = async (app: FastifyInstance) => {
  app.post<{ Reply: ErrorResponse | { wallet: unknown } }>(
    "/dev/fund-wallet",
    { preHandler: app.authenticate },
    async (request, reply) => {
      if (!env.ENABLE_DEV_ROUTES || env.NODE_ENV === "production") {
        throw forbidden("Dev routes are disabled");
      }

      const parsedBody = fundWalletBodySchema.safeParse(request.body);
      if (!parsedBody.success) {
        const { statusCode, body } = toErrorResponse(
          badRequest("Request validation failed", parsedBody.error.flatten()),
        );
        return reply.status(statusCode).send(body);
      }

      let walletAddress = parsedBody.data.walletAddress;
      if (!walletAddress) {
        walletAddress = request.currentUser?.wallet.publicKey;
      }

      if (!walletAddress) {
        throw notFound("Wallet not found for authenticated user", {
          userId: request.currentUser?.id,
        });
      }

      const balance = await chainService.fundDemoWallet(walletAddress!, parsedBody.data.amount);
      request.log.info(
        {
          walletAddress,
          amount: parsedBody.data.amount,
          environment: balance.environment,
        },
        "demo wallet funded",
      );

      return reply.send({ wallet: balance });
    },
  );

  app.post<{ Reply: ErrorResponse | { ok: boolean } }>(
    "/dev/reset-demo",
    { preHandler: app.authenticate },
    async (_request, reply) => {
      if (!env.ENABLE_DEV_ROUTES || env.NODE_ENV === "production") {
        throw forbidden("Dev routes are disabled");
      }

      await supabase.from("votes").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("proof_submissions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("commitment_validators").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("commitments").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("demo_escrows").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("demo_wallet_balances").delete().neq("wallet_address", "");

      return reply.send({ ok: true });
    },
  );
};
