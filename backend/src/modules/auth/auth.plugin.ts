import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { extractBearerToken, verifySupabaseAccessToken } from "./auth.verifier.js";
import { resolveAuthenticatedUser } from "./auth.service.js";
import type { AuthenticatedAppUser, SupabaseAuthUserProfile } from "./auth.types.js";

declare module "fastify" {
  interface FastifyRequest {
    auth: SupabaseAuthUserProfile | null;
    currentUser: AuthenticatedAppUser | null;
  }

  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

export const registerAuthPlugin = async (app: FastifyInstance) => {
  app.decorateRequest("auth", null);
  app.decorateRequest("currentUser", null);
  app.decorate(
    "authenticate",
    async function authenticate(request: FastifyRequest) {
      const accessToken = extractBearerToken(request.headers.authorization);
      const profile = await verifySupabaseAccessToken(accessToken);
      const currentUser = await resolveAuthenticatedUser(profile);

      request.auth = profile;
      request.currentUser = currentUser;
    },
  );
};
