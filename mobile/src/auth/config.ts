import Constants from "expo-constants";

type ExpoExtra = {
  auth0Domain?: string;
  auth0Scheme?: string;
  auth0ClientId?: string;
  auth0Audience?: string;
  apiBaseUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtra;

export const authConfig = {
  auth0Domain: extra.auth0Domain?.trim() ?? "",
  auth0Scheme: extra.auth0Scheme?.trim() ?? "pact",
  auth0ClientId: extra.auth0ClientId?.trim() ?? "",
  auth0Audience: extra.auth0Audience?.trim() ?? "",
  apiBaseUrl: extra.apiBaseUrl?.trim().replace(/\/+$/, "") ?? "",
};

export const isAuthConfigured =
  Boolean(authConfig.auth0Domain) &&
  Boolean(authConfig.auth0ClientId) &&
  Boolean(authConfig.auth0Audience) &&
  Boolean(authConfig.apiBaseUrl);
