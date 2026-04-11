import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { env } from "../../lib/env.js";
import { badRequest, forbidden, notFound, type ErrorResponse, toErrorResponse } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";
import { chainService } from "../chain/chain.service.js";
import { findWalletByUserId } from "../../repositories/wallet.repo.js";

const fundWalletBodySchema = z.object({
  userId: z.string().uuid().optional(),
  walletAddress: z.string().trim().min(1).optional(),
  amount: z.number().positive().max(env.MAX_DEMO_STAKE_AMOUNT).default(100),
}).refine((value) => value.userId || value.walletAddress, {
  message: "Either userId or walletAddress is required",
});

export const registerDevRoutes = async (app: FastifyInstance) => {
  app.post<{ Reply: ErrorResponse | { wallet: unknown } }>(
    "/dev/fund-wallet",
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
      if (!walletAddress && parsedBody.data.userId) {
        const wallet = await findWalletByUserId(parsedBody.data.userId);
        if (!wallet) {
          throw notFound("Wallet not found", { userId: parsedBody.data.userId });
        }
        walletAddress = wallet.public_key;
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
