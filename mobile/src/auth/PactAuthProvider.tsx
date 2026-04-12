import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth0 } from "react-native-auth0";

import { fetchCurrentUser, type CurrentUserResponse } from "./api";
import { authConfig, isAuthConfigured } from "./config";

type PactAuthContextValue = {
  currentUser: CurrentUserResponse | null;
  error: string | null;
  getAccessToken: () => Promise<string>;
  isConfigured: boolean;
  isLoading: boolean;
  isSignedIn: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
};

const PactAuthContext = createContext<PactAuthContextValue | null>(null);
const AUTH_SCOPE = "openid profile email";
const getWebRedirectUrl = () =>
  typeof window === "undefined" ? undefined : window.location.origin;

const normalizeError = (error: unknown): string => {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return "Something went wrong while contacting Auth0";
};

export const PactAuthProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { authorize, clearSession, getApiCredentials, hasValidCredentials, isLoading, user } =
    useAuth0();
  const [currentUser, setCurrentUser] = useState<CurrentUserResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const getAccessToken = useCallback(async (): Promise<string> => {
    const credentials = await getApiCredentials(authConfig.auth0Audience, AUTH_SCOPE);
    return credentials.accessToken;
  }, [getApiCredentials]);

  const refreshCurrentUser = async () => {
    if (!isAuthConfigured) {
      setCurrentUser(null);
      setError(null);
      setIsBootstrapping(false);
      return;
    }

    try {
      const accessToken = await getAccessToken();
      const me = await fetchCurrentUser(accessToken);
      setCurrentUser(me);
      setError(null);
    } catch (refreshError) {
      setCurrentUser(null);
      setError(normalizeError(refreshError));
      throw refreshError;
    } finally {
      setIsBootstrapping(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (isLoading) {
        return;
      }

      if (!isAuthConfigured) {
        if (!cancelled) {
          setCurrentUser(null);
          setError(null);
          setIsBootstrapping(false);
        }
        return;
      }

      try {
        const hasCredentials = user ? true : await hasValidCredentials();
        if (!hasCredentials) {
          if (!cancelled) {
            setCurrentUser(null);
            setError(null);
            setIsBootstrapping(false);
          }
          return;
        }

        const accessToken = await getAccessToken();
        const me = await fetchCurrentUser(accessToken);
        if (!cancelled) {
          setCurrentUser(me);
          setError(null);
          setIsBootstrapping(false);
        }
      } catch (bootstrapError) {
        if (!cancelled) {
          setCurrentUser(null);
          setError(normalizeError(bootstrapError));
          setIsBootstrapping(false);
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [getAccessToken, hasValidCredentials, isLoading, user]);

  const login = async () => {
    setIsBootstrapping(true);
    setError(null);

    try {
      await authorize(
        {
          audience: authConfig.auth0Audience,
          redirectUrl: getWebRedirectUrl(),
          scope: AUTH_SCOPE,
        },
        {
          customScheme: authConfig.auth0Scheme,
        },
      );
      await refreshCurrentUser();
    } catch (loginError) {
      setIsBootstrapping(false);
      const message = normalizeError(loginError);
      if (message !== "a0.session.user_cancelled") {
        setError(message);
      }
    }
  };

  const logout = async () => {
    try {
      await clearSession({}, { customScheme: authConfig.auth0Scheme });
    } catch (logoutError) {
      const message = normalizeError(logoutError);
      if (message !== "a0.session.user_cancelled") {
        setError(message);
      }
    } finally {
      setCurrentUser(null);
      setIsBootstrapping(false);
    }
  };

  const value = useMemo<PactAuthContextValue>(
    () => ({
      currentUser,
      error,
      getAccessToken,
      isConfigured: isAuthConfigured,
      isLoading: isLoading || isBootstrapping,
      isSignedIn: Boolean(currentUser),
      login,
      logout,
      refreshCurrentUser,
    }),
    [currentUser, error, getAccessToken, isBootstrapping, isLoading],
  );

  return <PactAuthContext.Provider value={value}>{children}</PactAuthContext.Provider>;
};

export const usePactAuth = () => {
  const context = useContext(PactAuthContext);
  if (!context) {
    throw new Error("usePactAuth must be used within PactAuthProvider");
  }

  return context;
};
