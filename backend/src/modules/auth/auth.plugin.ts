import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { buildAuth0UserProfile, extractBearerToken, verifyAuth0AccessToken } from "./auth.verifier.js";
import { resolveAuthenticatedUser } from "./auth.service.js";
import type { Auth0AccessTokenClaims, AuthenticatedAppUser } from "./auth.types.js";

declare module "fastify" {
  interface FastifyRequest {
    auth: Auth0AccessTokenClaims | null;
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
      const claims = await verifyAuth0AccessToken(accessToken);
      const profile = await buildAuth0UserProfile(claims, accessToken);
      const currentUser = await resolveAuthenticatedUser(profile);

      request.auth = claims;
      request.currentUser = currentUser;
    },
  );
};
