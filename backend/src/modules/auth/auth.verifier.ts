import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

import { env } from "../../lib/env.js";
import { unauthorized } from "../../lib/errors.js";
import type { Auth0AccessTokenClaims, Auth0UserProfile } from "./auth.types.js";

const normalizeIssuer = (issuer: string) =>
  issuer.endsWith("/") ? issuer : `${issuer}/`;

const auth0Issuer = normalizeIssuer(env.AUTH0_ISSUER_BASE_URL);
const jwks = createRemoteJWKSet(new URL(".well-known/jwks.json", auth0Issuer));

export const extractBearerToken = (authorizationHeader?: string): string => {
  if (!authorizationHeader) {
    throw unauthorized("Missing bearer token");
  }

  const [scheme, token, ...rest] = authorizationHeader.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token || rest.length > 0) {
    throw unauthorized("Malformed bearer token");
  }

  return token;
};

export const verifyAuth0AccessToken = async (
  token: string,
  options: {
    issuer?: string;
    audience?: string;
    keySet?: JWTVerifyGetKey;
  } = {},
): Promise<Auth0AccessTokenClaims> => {
  try {
    const { payload } = await jwtVerify(token, options.keySet ?? jwks, {
      issuer: normalizeIssuer(options.issuer ?? auth0Issuer),
      audience: options.audience ?? env.AUTH0_AUDIENCE,
    });

    if (!payload.sub || typeof payload.sub !== "string") {
      throw unauthorized("Auth0 token is missing subject claim");
    }

    return payload as Auth0AccessTokenClaims;
  } catch (error) {
    throw unauthorized("Invalid or expired access token", {
      cause: error instanceof Error ? error.message : String(error),
    });
  }
};

export const fetchAuth0UserProfile = async (
  accessToken: string,
): Promise<Partial<Auth0UserProfile>> => {
  const response = await fetch(new URL("userinfo", auth0Issuer), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw unauthorized("Could not load Auth0 profile", {
      status: response.status,
    });
  }

  const body = (await response.json()) as Partial<Auth0UserProfile>;
  return body;
};

export const buildAuth0UserProfile = async (
  claims: Auth0AccessTokenClaims,
  accessToken: string,
): Promise<Auth0UserProfile> => {
  const userInfo =
    claims.email && claims.name
      ? {}
      : await fetchAuth0UserProfile(accessToken);

  const email = (claims.email ?? userInfo.email)?.trim().toLowerCase();
  if (!email) {
    throw unauthorized("Auth0 profile is missing an email address");
  }

  const name = (claims.name ?? userInfo.name)?.trim() || email.split("@")[0] || "Pact User";
  const picture = claims.picture ?? userInfo.picture ?? null;

  return {
    sub: claims.sub,
    email,
    name,
    picture,
  };
};
